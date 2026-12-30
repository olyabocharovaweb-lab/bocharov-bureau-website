"use client";

import type { Editor } from "@tiptap/react";
import { ArrowLeft, ArrowUpRight, CircleAlert, Eye, ImagePlus, Info, PanelRight } from "lucide-react";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, type DragEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { deletePost, savePost, type PostInput } from "@/lib/admin/actions";
import { docText, slugify, type ArticleDoc } from "@/lib/blog/content";
import { cn } from "@/lib/cn";
import { dropCopy, isPlaceholder, isSame, isShortcut, newestSaved, readCopy, rememberSaved, signature, writeCopy, type EditablePost } from "./EditorData";
import { EditorPublish } from "./EditorPublish";
import { EditorSettings } from "./EditorSettings";
import { AdminButton, buttonClass, Field, Input, Status } from "./fields";
import { MediaPicker } from "./MediaPicker";
import { RichText } from "./RichText";
import { rescueFocus, useUi } from "./Ui";
import { uploadImage } from "./upload";

const AUTOSAVE = 1500;
const RETRY = 10_000;
const warn = (e: BeforeUnloadEvent) => e.preventDefault();

type Intent = PostInput["intent"];
type Failure = { kind?: "connection" | "session" | "address" | "conflict"; text: string; intent: Intent; edits: number; theirs?: EditablePost };

/**
 * Next keeps a page that was left, with its state: effects are cleaned up when it is hidden and run again when it is shown.
 * The component holds the newest text; the `post` prop may be older than that, because autosaves don't refresh the page.
 */
export function PostEditor({ post, site }: { post: EditablePost; site: string }) {
  const router = useRouter();
  const { confirm, toast } = useUi();
  const [start] = useState(() => newestSaved(post));
  const [f, setF] = useState(start);
  const [content, setContent] = useState(start.content);
  /** Grows when the whole text is replaced: the text editor is then built anew. */
  const [textKey, setTextKey] = useState(0);
  const [slugTouched, setSlugTouched] = useState(!!start.slug);
  const [dirty, setDirty] = useState(false);
  /** Grows with every edit: restarts the autosave timer, and tells whether something was typed during a save. */
  const [edits, setEdits] = useState(0);
  const [saving, setSaving] = useState<Intent | "auto" | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  /** Unsaved changes found in this browser */
  const [offer, setOffer] = useState<{ copy: EditablePost; outdated: boolean } | null>(null);
  const [settings, setSettings] = useState<"" | "top" | "address">("");
  const [publishing, setPublishing] = useState(false);
  const [picking, setPicking] = useState(false);
  const [uploading, setUploading] = useState(false);

  // The newest values for saves that start later than the render they were created in
  const latest = useRef({
    f: start,
    content: start.content,
    version: start.version,
    edits: 0,
    dirty: false,
    saving: false,
    conflict: false,
    deleted: false,
    /** An older copy waits for «Restore» or «Discard»: it must not be overwritten */
    offered: false,
    checkedCopy: false,
    typingAddress: false,
    /** The address that was sent and the one the server gave */
    address: { sent: "", given: "" },
    /** What was sent when the connection broke: it may have been saved all the same */
    unanswered: [] as string[],
  });
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const page = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLDivElement>(null);
  const summary = useRef<HTMLTextAreaElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const editor = useRef<Editor | null>(null);

  const held = (): EditablePost => ({ ...latest.current.f, content: latest.current.content, version: latest.current.version });
  const show = (patch: Partial<EditablePost>) => {
    latest.current.f = { ...latest.current.f, ...patch };
    setF(latest.current.f);
  };
  const touch = () => {
    latest.current.edits++;
    latest.current.dirty = true;
    setEdits(latest.current.edits);
    setDirty(true);
  };
  const clean = () => {
    latest.current.dirty = false;
    setDirty(false);
    dropCopy(post.id, latest.current.offered);
  };
  const set = (patch: Partial<EditablePost>) => {
    show(patch);
    touch();
  };
  /** Puts the unsaved changes into the browser's storage. */
  const keepCopy = () => {
    if (latest.current.dirty) writeCopy(held(), latest.current.offered);
  };
  /** Replaces everything on the screen. */
  const load = (p: EditablePost) => {
    Object.assign(latest.current, { f: p, content: p.content, version: p.version, conflict: false, unanswered: [] });
    setF(p);
    setContent(p.content);
    setTextKey((k) => k + 1);
    setSlugTouched(!!p.slug);
    setFailure(null);
    clean();
  };
  /** Continues from a version saved elsewhere, with the text on the screen. */
  const adopt = (p: EditablePost) => {
    latest.current.version = p.version;
    latest.current.conflict = false;
    show({ status: p.status, ...(p.status === "published" ? { slug: p.slug } : {}) });
  };
  /** The server gives a draft a free address when its own is taken. Not shown while the person is typing one. */
  const showAddress = () => {
    const { f: now, address, typingAddress } = latest.current;
    if (!typingAddress && now.status === "draft" && address.given !== address.sent && slugify(now.slug) === address.sent) show({ slug: address.given });
  };
  const published = f.status === "published";

  /** Saves go one after another: each needs the version number that the previous one returned. */
  const save = (intent: Intent, auto = false): Promise<boolean> => {
    const run = async (): Promise<boolean> => {
      const now = latest.current;
      if (now.deleted) return true;
      // An autosave that waited in the queue must not change the site if the post was published meanwhile, nor decide a conflict.
      if (auto && (!now.dirty || now.conflict || now.f.status === "published")) return !now.dirty;
      const at = now.edits;
      // Plain objects: the editor's own have no prototype, and Server Actions refuse those.
      const sent: EditablePost = { ...held(), content: JSON.parse(JSON.stringify(now.content)) as ArticleDoc };
      const { id, version, title, excerpt, cover, coverAlt, seoTitle, seoDescription, date } = sent;
      const live = sent.status === "published";
      // A draft may be saved before it has a title or an address.
      const slug = live ? sent.slug : slugify(sent.slug) || `draft-${id.slice(0, 8)}`;
      const fail = (failed: Omit<Failure, "intent" | "edits">) => {
        now.conflict = failed.kind === "conflict";
        setFailure({ ...failed, intent, edits: at });
        keepCopy();
        return false;
      };
      setSaving(auto ? "auto" : intent);
      now.saving = true;
      try {
        const result = await savePost(
          { id, version, title: title.trim() || (live ? "" : "Untitled"), slug, excerpt, coverId: cover?.id ?? null, coverAlt, seoTitle, seoDescription, date, intent },
          sent.content,
        );
        if (!result.ok) {
          const theirs = result.current;
          if (theirs && now.unanswered.includes(signature(theirs))) {
            // Not somebody else's: our own save, whose answer was lost with the connection
            now.unanswered = [];
            adopt(theirs);
            setFailure(null);
            const reached = intent === "save" || theirs.status === (intent === "publish" ? "published" : "draft");
            if (reached && signature(held()) === signature(theirs)) {
              rememberSaved(theirs);
              clean();
              return true;
            }
            // The lost answer was «published»: what was typed since then waits for Update
            if (intent === "save" && theirs.status !== sent.status) return false;
            return await run();
          }
          return fail({ kind: result.kind, text: result.error, theirs });
        }
        now.version = result.version;
        now.unanswered = [];
        now.conflict = false;
        now.address = { sent: slug, given: result.slug };
        show({
          status: result.status,
          ...(result.status === "published" ? { slug: result.slug } : {}),
          ...(now.f.date === date ? { date: result.date } : {}),
        });
        showAddress();
        rememberSaved({ ...sent, version: result.version, status: result.status, date: result.date, slug: isPlaceholder(result.slug) ? "" : result.slug });
        // «This address is taken» stays in the publish window until it is read
        setFailure((x) => (auto && x?.kind === "address" ? x : null));
        if (now.edits === at) clean();
        else keepCopy();
        return true;
      } catch {
        // The first ones are the likeliest to have reached the server
        if (now.unanswered.length < 20) now.unanswered.push(signature(sent));
        return fail({ kind: "connection", text: "Not saved. Check the connection: your text is still here." });
      } finally {
        setSaving(null);
        now.saving = false;
      }
    };
    const result = queue.current.then(run);
    queue.current = result;
    return result;
  };

  /** Saves and tells what has changed on the site. */
  const act = async (intent: Intent) => {
    const ok = await save(intent);
    const now = latest.current;
    if (now.conflict || (ok && intent === "publish")) setPublishing(false);
    if (!ok) return;
    rescueFocus();
    const href = `/blog/${now.f.slug}`;
    if (intent === "publish") toast({ text: "Published.", link: { href, label: "View the post" } });
    else if (intent === "unpublish") toast({ text: "The post is a draft again." });
    else if (now.f.status === "published") toast({ text: "The post is updated on the site.", link: { href, label: "View" } });
  };

  const retry = (byHand: boolean) => {
    const now = latest.current;
    if (!failure || now.saving) return;
    if (now.f.status === "draft") void save("save");
    // On the site only what the person asked for: not the text typed since then
    else if (byHand || (failure.intent === "save" && failure.edits === now.edits)) void act(failure.intent);
  };

  const keepMine = () => {
    if (!failure?.theirs) return;
    const before = latest.current.f.status;
    adopt(failure.theirs);
    setFailure(null);
    touch();
    // Published or unpublished by the other person: the next step is not the one that was asked for
    if (failure.theirs.status === before) void act(failure.intent);
  };
  const loadTheirs = async () => {
    const theirs = failure?.theirs;
    if (!theirs || !(await confirm({ title: "Load the other version?", text: "Your version of this post will be lost.", action: "Load", danger: true }))) return;
    rememberSaved(theirs);
    load(theirs);
  };

  const restore = async () => {
    if (!offer) return;
    if (latest.current.edits > 0 && !(await confirm({ title: "Restore the changes?", text: "They will replace what you have typed since you opened the post.", action: "Restore" }))) return;
    const { copy, outdated } = offer;
    const { f: now, version } = latest.current;
    // Based on an older version: saving it will ask which one to keep
    load({ ...copy, status: now.status, slug: now.status === "published" ? now.slug : copy.slug, version: outdated ? copy.version : version });
    latest.current.offered = false;
    setOffer(null);
    touch();
    keepCopy();
    rescueFocus();
  };
  const discardCopy = async () => {
    if (!(await confirm({ title: "Discard the changes?", text: "The changes that weren't saved will be lost.", action: "Discard", danger: true }))) return;
    rescueFocus();
    latest.current.offered = false;
    setOffer(null);
    dropCopy(post.id);
    keepCopy();
  };

  // Changes left from the last time. Once: when the page is shown again, it still has them itself.
  const findCopy = useEffectEvent(() => {
    const now = latest.current;
    if (now.checkedCopy) return;
    now.checkedCopy = true;
    const later = readCopy(post.id, true);
    // The earlier copy was offered before and passed over
    if (later && !isSame(later, held())) writeCopy(later);
    dropCopy(post.id, true);
    const copy = readCopy(post.id);
    if (!copy) return;
    if (isSame(copy, held())) return dropCopy(post.id);
    now.offered = true;
    setOffer({ copy, outdated: copy.version !== now.version });
  });
  useEffect(() => findCopy(), []);

  // Saved elsewhere meanwhile, and nothing was changed here
  const loadNewer = useEffectEvent((p: EditablePost) => {
    const now = latest.current;
    if (p.version > now.version && !now.dirty && !now.saving && !now.deleted) load(p);
  });
  useEffect(() => loadNewer(post), [post]);

  // Drafts save themselves; a published post changes on the site only when asked to.
  const autosave = useEffectEvent(() => void save("save", true));
  useEffect(() => {
    if (!dirty || published) return;
    const t = setTimeout(() => autosave(), AUTOSAVE);
    return () => clearTimeout(t);
  }, [edits, dirty, published]);

  const store = useEffectEvent(keepCopy);
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => store(), 400);
    return () => clearTimeout(t);
  }, [edits, dirty]);

  // Leaving right after typing: with the browser's Back button, by closing the tab, by switching to another app on the phone
  const flush = useEffectEvent(() => {
    keepCopy();
    // The page that is shown now, usually the list, was remembered before this save
    void save("save", true).then(() => router.refresh());
  });
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && store();
    const onLeave = () => store();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onLeave);
      flush();
    };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const retryAlone = useEffectEvent(() => retry(false));
  useEffect(() => {
    if (failure?.kind !== "connection") return;
    const again = () => retryAlone();
    const t = setInterval(again, RETRY);
    window.addEventListener("online", again);
    return () => {
      clearInterval(t);
      window.removeEventListener("online", again);
    };
  }, [failure]);

  const onSaveKey = useEffectEvent(() => {
    const now = latest.current;
    if (now.f.status === "draft") void save("save");
    else if (now.dirty) toast({ text: "Press Update to put the changes on the site." });
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isShortcut(e, "S")) return;
      e.preventDefault();
      if (!e.repeat) onSaveKey();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // The toolbar and the settings stick right under the header, whose height changes with the messages in it
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const observer = new ResizeObserver(() => el.offsetHeight && page.current?.style.setProperty("--adm-top", `${el.offsetHeight}px`));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const leave = async () => {
    if (latest.current.dirty && (published || !(await save("save")))) {
      const question = published
        ? { title: "Leave without updating?", text: "Your changes to this post are not on the site yet and will be lost." }
        : { title: "Leave without saving?", text: "The last changes could not be saved and will be lost." };
      if (!(await confirm({ ...question, action: "Leave", danger: true }))) return;
      // Back to the saved state, otherwise the page kept in memory would show these changes again
      load(newestSaved(post));
    }
    router.push("/admin");
  };
  const unpublish = async () => {
    if (await confirm({ title: "Unpublish this post?", text: "It will disappear from the site and stay here as a draft.", action: "Unpublish" })) void act("unpublish");
  };
  const remove = async () => {
    const text = published ? "It will disappear from the site and can't be restored." : "It can't be restored.";
    if (!(await confirm({ title: "Delete this post?", text, action: "Delete post", danger: true }))) return;
    const now = latest.current;
    now.deleted = true;
    now.offered = false;
    clean();
    await queue.current;
    try {
      await deletePost(post.id);
    } catch (e) {
      unstable_rethrow(e); // the way to the list
      now.deleted = false;
      touch();
      toast({ bad: true, text: "The post was not deleted. Check the connection and try again." });
    }
  };
  const preview = async () => {
    // Opened right on the click, otherwise the browser blocks it as a pop-up.
    const tab = window.open("", "_blank");
    if (latest.current.dirty && !published && !(await save("save"))) return tab?.close();
    if (tab) tab.location.href = `/admin/preview/${post.id}`;
  };
  const closeSettings = () => {
    setSettings("");
    settingsButton.current?.focus();
  };
  const closePublish = () => {
    setPublishing(false);
    // Said in the window and has nothing to do with the draft
    setFailure((x) => (x?.intent === "publish" && (!x.kind || x.kind === "address") ? null : x));
  };

  const onCover = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      set({ cover: await uploadImage(file) });
    } catch (e) {
      toast({ bad: true, text: e instanceof Error ? e.message : "The cover was not uploaded." });
    } finally {
      setUploading(false);
    }
  };
  const dropCover = {
    onDragOver: (e: DragEvent) => e.preventDefault(),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      void onCover(e.dataTransfer.files[0]);
    },
  };
  const text = docText(content);
  const words = text ? text.split(" ").length : 0;
  const [state, short] = saving
    ? ["Saving…"]
    : dirty
      ? published
        ? ["Changes not on the site yet", "Not updated"]
        : ["Not saved yet", "Not saved"]
      : [published ? "Up to date" : "Saved"];

  return (
    <div ref={page}>
      <div ref={header} className="sticky top-0 z-20 bg-bg-page">
        <header className="flex h-56 items-center justify-between gap-8 border-b border-border-default px-8 md:px-16">
          <div className="flex min-w-0 items-center gap-8">
            <AdminButton look="quiet" onClick={() => void leave()} aria-label="Back to posts">
              <ArrowLeft size={18} aria-hidden="true" />
              <span className="hidden md:inline">Posts</span>
            </AdminButton>
            <div className="flex min-w-0 flex-col md:flex-row md:items-center md:gap-8">
              <Status published={published} />
              <span role="status" className="truncate text-adm-muted body-2xs">
                <span className="hidden md:inline">{state}</span>
                <span className="md:hidden">{short ?? state}</span>
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center md:gap-8">
            {published ? (
              <a href={`/blog/${f.slug}`} target="_blank" aria-label="View on the site" className={buttonClass("quiet")}>
                <span className="hidden md:inline">View on the site</span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            ) : (
              <AdminButton look="quiet" onClick={() => void preview()} aria-label="Preview">
                <Eye size={18} aria-hidden="true" />
                <span className="hidden md:inline">Preview</span>
              </AdminButton>
            )}
            <AdminButton
              ref={settingsButton}
              look="quiet"
              aria-label="Post settings"
              aria-expanded={!!settings}
              onClick={() => (settings ? closeSettings() : setSettings("top"))}
              className={cn(settings && "bg-adm-hover")}
            >
              <PanelRight size={18} aria-hidden="true" />
              <span className="hidden lg:inline">Settings</span>
            </AdminButton>
            {published ? (
              <AdminButton look="primary" busy={saving === "save"} disabled={!dirty} onClick={() => void act("save")}>Update</AdminButton>
            ) : (
              <AdminButton look="primary" onClick={() => setPublishing(true)}>Publish</AdminButton>
            )}
          </div>
        </header>
        {offer && (
          <Bar text="You have changes that weren't saved.">
            <AdminButton onClick={() => void restore()}>Restore</AdminButton>
            <AdminButton look="quiet" onClick={() => void discardCopy()}>Discard</AdminButton>
          </Bar>
        )}
        {failure && !publishing && (
          <Bar bad text={failure.text}>
            {failure.kind === "conflict" && (
              <>
                <AdminButton onClick={keepMine}>Keep my version</AdminButton>
                <AdminButton onClick={() => void loadTheirs()}>Load the other version</AdminButton>
              </>
            )}
            {failure.kind === "session" && (
              <a href="/admin/login" target="_blank" className={buttonClass()}>
                Sign in
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            )}
            {(failure.kind === "session" || failure.kind === "connection") && <AdminButton busy={!!saving} onClick={() => retry(true)}>Try again</AdminButton>}
          </Bar>
        )}
      </div>

      <div className="flex items-start">
        <main className="min-w-0 flex-1 px-20 pt-24 lg:pt-40">
          <h1 className="sr-only">Edit post</h1>
          <div className="mx-auto flex w-full max-w-article flex-col gap-16">
            <textarea
              rows={1}
              aria-label="Title"
              placeholder="Title"
              value={f.title}
              maxLength={200}
              onKeyDown={(e) => onEnter(e, () => summary.current?.focus())}
              onChange={(e) => {
                const title = e.target.value.replace(/\n/g, " ");
                set({ title, ...(slugTouched || published ? {} : { slug: slugify(title) }) });
              }}
              className="adm-grow pt-16 heading-h4 lg:heading-h2"
            />
            <textarea
              ref={summary}
              rows={1}
              aria-label="Summary"
              placeholder="Summary: one or two sentences for the list of posts"
              value={f.excerpt}
              maxLength={400}
              onKeyDown={(e) => onEnter(e, () => editor.current?.commands.focus("start"))}
              onChange={(e) => set({ excerpt: e.target.value })}
              className="adm-grow text-text-primary body-m"
            />
            {f.cover ? (
              <figure {...dropCover} className="flex flex-col gap-16 md:flex-row md:items-start">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin only */}
                <img src={f.cover.url} alt="" width={f.cover.width} height={f.cover.height} className={cn("aspect-post-cover w-full rounded-md object-cover md:w-1/3", uploading && "opacity-50")} />
                <div className="flex min-w-0 flex-1 flex-col gap-12">
                  <Field label="Cover description" hint="For people who can't see the image, and for search. Needed to publish.">
                    <Input value={f.coverAlt} maxLength={300} onChange={(e) => set({ coverAlt: e.target.value })} />
                  </Field>
                  <div className="flex gap-8">
                    <AdminButton busy={uploading} onClick={() => setPicking(true)}>Replace cover</AdminButton>
                    <AdminButton look="quiet" onClick={() => set({ cover: null, coverAlt: "" })}>Remove</AdminButton>
                  </div>
                </div>
              </figure>
            ) : (
              <button
                type="button"
                {...dropCover}
                onClick={() => setPicking(true)}
                disabled={uploading}
                className="flex h-72 w-full items-center justify-center gap-10 rounded-md bg-adm-panel text-adm-muted label-s hover:bg-adm-hover"
              >
                <ImagePlus size={20} aria-hidden="true" />
                {uploading ? "Uploading the cover…" : "Add a cover, or drop an image here"}
              </button>
            )}
            <RichText
              key={textKey}
              content={content}
              editorRef={editor}
              onChange={(doc) => {
                latest.current.content = doc;
                setContent(doc);
                touch();
              }}
            />
          </div>
        </main>

        {settings && (
          <EditorSettings
            key={settings}
            f={f}
            site={site}
            words={words}
            atAddress={settings === "address"}
            set={set}
            onAddress={(slug) => {
              setSlugTouched(!!slug);
              set({ slug });
            }}
            onAddressFocus={(on) => {
              latest.current.typingAddress = on;
              if (on) return;
              const tidy = slugify(latest.current.f.slug);
              if (latest.current.f.slug !== tidy) set({ slug: tidy });
              showAddress();
            }}
            onUnpublish={() => void unpublish()}
            onDelete={() => void remove()}
            onClose={closeSettings}
          />
        )}
      </div>

      {picking && (
        <MediaPicker
          title="Choose a cover"
          onClose={() => setPicking(false)}
          onPick={(cover) => {
            setPicking(false);
            set({ cover });
          }}
        />
      )}
      {publishing && (
        <EditorPublish
          f={f}
          content={content}
          words={words}
          site={site}
          busy={saving === "publish"}
          error={failure?.intent === "publish" ? failure.text : undefined}
          addressTaken={failure?.kind === "address"}
          onPublish={() => void act("publish")}
          onAddress={() => {
            closePublish();
            setSettings("address");
          }}
          onClose={closePublish}
        />
      )}
    </div>
  );
}

/** Enter goes to the next field; not the Enter that only confirms a word in an input method */
function onEnter(e: ReactKeyboardEvent, next: () => void) {
  if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
  e.preventDefault();
  next();
}

/** A message under the header, with what can be done about it */
function Bar({ text, bad, children }: { text: string; bad?: boolean; children: ReactNode }) {
  const Icon = bad ? CircleAlert : Info;
  return (
    <div
      role={bad ? "alert" : "status"}
      className={cn("flex min-h-56 flex-wrap items-center gap-x-16 gap-y-8 border-b border-border-default px-16 py-8 body-xs md:px-32", bad ? "bg-adm-danger-soft text-adm-danger" : "bg-adm-accent-soft")}
    >
      <span className="flex items-center gap-8">
        <Icon size={16} aria-hidden="true" className="shrink-0" />
        {text}
      </span>
      <span className="flex flex-wrap gap-8">{children}</span>
    </div>
  );
}
