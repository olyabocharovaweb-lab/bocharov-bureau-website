"use client";

import { Extension } from "@tiptap/core";
import { Plugin, PluginKey, TextSelection, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { useEditorState, type Editor } from "@tiptap/react";
import {
  Bold, Code, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Minus, Quote, Redo2, SquareCode, Strikethrough, Trash2, Undo2, Unlink, X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { safeHref } from "@/lib/blog/content";
import { AdminButton, IconButton, Input } from "./fields";
import { MediaPicker } from "./MediaPicker";
import type { Uploaded } from "./upload";

const DESKTOP = "(min-width: 1024px)";
const onDesktopChange = (cb: () => void) => {
  const media = window.matchMedia(DESKTOP);
  media.addEventListener("change", cb);
  return () => media.removeEventListener("change", cb);
};
export const useDesktop = () => useSyncExternalStore(onDesktopChange, () => window.matchMedia(DESKTOP).matches, () => true);

const marked = new PluginKey<boolean>("markedSelection");
/** Keeps the selected words visible while the focus is in the link field. A decoration: nothing gets into the article. */
export const MarkedSelection = Extension.create({
  name: "markedSelection",
  addProseMirrorPlugins: () => [
    new Plugin<boolean>({
      key: marked,
      state: { init: () => false, apply: (tr, on) => (tr.getMeta(marked) as boolean | undefined) ?? on },
      props: {
        decorations(state) {
          const { from, to, empty } = state.selection;
          if (!marked.getState(state) || empty) return null;
          return DecorationSet.create(state.doc, [Decoration.inline(from, to, { class: "bg-adm-accent-soft text-adm-accent" })]);
        },
      },
    }),
  ],
});

/** Puts the cursor into an empty paragraph after the image at `pos`: with the image selected, the next letter would replace it. */
function cursorAfterImage(tr: Transaction, pos: number) {
  const after = pos + 1;
  const next = tr.doc.nodeAt(after);
  if (next?.type.name !== "paragraph" || next.content.size) tr.insert(after, tr.doc.type.schema.nodes.paragraph.create());
  tr.setSelection(TextSelection.create(tr.doc, after + 1)).scrollIntoView();
  return true;
}

/** Images stand between the blocks of the article, never inside a list or a quote: those can't keep them. */
export const insertImage = (editor: Editor, { url, width, height }: Uploaded, at?: number) =>
  editor
    .chain()
    .focus()
    .command(({ tr }) => {
      const $at = tr.doc.resolve(Math.min(at ?? tr.selection.to, tr.doc.content.size));
      const block = $at.depth ? $at.node(1) : null;
      let from = $at.pos;
      let to = from;
      if (block) {
        const empty = block.type.name === "paragraph" && !block.content.size;
        const atStart = $at.depth === 1 && $at.parentOffset === 0;
        from = empty || atStart ? $at.before(1) : $at.after(1);
        to = empty ? $at.after(1) : from;
      }
      tr.replaceWith(from, to, tr.doc.type.schema.nodes.image.create({ src: url, width, height, alt: "" }));
      return cursorAfterImage(tr, from);
    })
    .run();

type Tool = { Icon: LucideIcon; title: string; active?: boolean; disabled?: boolean; onPress: () => void };
/** On a phone the row scrolls, so the tools used most come first. */
const phoneOrder = ["Image", "Heading", "Bold", "Italic", "Link", "Bulleted list", "Numbered list", "Undo"];

/** One Tab stop, arrow keys inside. */
function Tools({ groups }: { groups: Tool[][] }) {
  const desktop = useDesktop();
  const [stop, setStop] = useState("");
  const all = groups.flat();
  const byTitle = (title: string) => all.filter((t) => t.title === title);
  const shown = desktop ? groups : [[...phoneOrder.flatMap(byTitle), ...all.filter((t) => !phoneOrder.includes(t.title))]];
  const enabled = shown.flat().filter((t) => !t.disabled);
  const current = enabled.find((t) => t.title === stop) ?? enabled[0];

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    const i = buttons.findIndex((b) => b === document.activeElement);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: -1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    buttons.at(to % buttons.length)?.focus();
  };

  return (
    // Moved left by the empty space around the first icon, so the icon stands exactly above the text
    <div className="relative -ml-14 lg:-ml-10">
      <div role="toolbar" aria-label="Formatting" onKeyDown={onKeyDown} className="flex h-48 items-center overflow-x-auto bg-bg-page p-4 max-lg:pr-32">
        {shown.map((tools, i) => (
          <div key={i} className={cn("flex gap-2", i > 0 && "ml-8 border-l border-border-default pl-8")}>
            {tools.map(({ Icon, title, active, disabled, onPress }) => (
              <button
                key={title}
                type="button"
                title={title}
                aria-label={title}
                aria-pressed={active}
                disabled={disabled}
                tabIndex={title === current?.title ? 0 : -1}
                onFocus={() => setStop(title)}
                // Keep the text selection while clicking
                onMouseDown={(e) => e.preventDefault()}
                onClick={onPress}
                className={cn(
                  "flex size-40 shrink-0 items-center justify-center rounded-sm disabled:opacity-40 lg:size-32",
                  active ? "bg-adm-accent-soft text-adm-accent" : "text-text-primary enabled:hover:bg-adm-hover",
                )}
              >
                <Icon size={18} aria-hidden="true" />
              </button>
            ))}
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-32 bg-linear-to-l from-bg-page to-transparent lg:hidden" />
    </div>
  );
}

function LinkForm({ editor, href, onClose }: { editor: Editor; href: string; onClose: () => void }) {
  const [error, setError] = useState("");
  const chain = () => editor.chain().focus();

  useEffect(() => {
    // The page was hidden and is shown again: this editor is gone, a new one is on its way
    if (editor.isDestroyed) return onClose();
    const mark = (on: boolean) => editor.view.dispatch(editor.state.tr.setMeta(marked, on));
    mark(true);
    // Back to the text = done with the link
    editor.on("focus", onClose);
    return () => {
      editor.off("focus", onClose);
      if (!editor.isDestroyed) mark(false);
    };
  }, [editor, onClose]);

  const cancel = () => {
    onClose();
    chain().run();
  };
  const remove = () => {
    chain().extendMarkRange("link").unsetLink().run();
    onClose();
  };
  const apply = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const raw = String(new FormData(e.currentTarget).get("href") ?? "").trim();
    // «example.com/page» → https://example.com/page
    const to = raw && !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(raw) ? `https://${raw}` : raw;
    if (!to) return remove();
    if (!safeHref(to)) return setError("This address can't be used for a link.");
    if (editor.state.selection.empty && !href) chain().insertContent({ type: "text", text: raw, marks: [{ type: "link", attrs: { href: to } }] }).run();
    else chain().extendMarkRange("link").setLink({ href: to }).run();
    onClose();
  };

  return (
    <form
      onSubmit={apply}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        cancel();
      }}
      className="flex h-48 items-center gap-4 md:gap-8"
    >
      <Input
        autoFocus
        name="href"
        aria-label="Link address"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "link-error" : undefined}
        placeholder="Paste a link"
        autoCapitalize="none"
        defaultValue={href}
        onChange={() => setError("")}
        className="min-w-0 flex-1"
      />
      <AdminButton type="submit" look="primary">Apply</AdminButton>
      {href && (
        <AdminButton onClick={remove} aria-label="Remove link">
          <Unlink size={18} aria-hidden="true" className="md:hidden" />
          <span className="hidden md:inline">Remove link</span>
        </AdminButton>
      )}
      <AdminButton look="quiet" onClick={cancel} aria-label="Cancel">
        <X size={18} aria-hidden="true" className="md:hidden" />
        <span className="hidden md:inline">Cancel</span>
      </AdminButton>
      <p id="link-error" role="alert" className="absolute inset-x-0 top-full bg-adm-danger-soft px-12 py-2 text-adm-danger body-2xs empty:hidden">{error}</p>
    </form>
  );
}

/** The bar over the text, always 52px high: the tools, the link field, or the description of the selected image. */
export function Toolbar({ editor, linking, onLink, onLinkClose }: { editor: Editor; linking: boolean; onLink: () => void; onLinkClose: () => void }) {
  const [picking, setPicking] = useState(false);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      pre: e.isActive("codeBlock"),
      link: e.isActive("link"),
      href: (e.getAttributes("link").href as string | undefined) ?? "",
      image: e.isActive("image"),
      alt: (e.getAttributes("image").alt as string | undefined) ?? "",
      undo: e.can().undo(),
      redo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  const groups: Tool[][] = [
    [
      { Icon: Heading2, title: "Heading", active: s.h2, onPress: () => chain().toggleHeading({ level: 2 }).run() },
      { Icon: Heading3, title: "Subheading", active: s.h3, onPress: () => chain().toggleHeading({ level: 3 }).run() },
    ],
    [
      { Icon: Bold, title: "Bold", active: s.bold, onPress: () => chain().toggleBold().run() },
      { Icon: Italic, title: "Italic", active: s.italic, onPress: () => chain().toggleItalic().run() },
      { Icon: Strikethrough, title: "Strikethrough", active: s.strike, onPress: () => chain().toggleStrike().run() },
      { Icon: Link2, title: "Link", active: s.link, onPress: onLink },
      { Icon: Code, title: "Inline code", active: s.code, onPress: () => chain().toggleCode().run() },
    ],
    [
      { Icon: List, title: "Bulleted list", active: s.bullet, onPress: () => chain().toggleBulletList().run() },
      { Icon: ListOrdered, title: "Numbered list", active: s.ordered, onPress: () => chain().toggleOrderedList().run() },
      // A quote keeps only paragraphs and lists, so a heading becomes a paragraph first
      { Icon: Quote, title: "Quote", active: s.quote, onPress: () => (s.h2 || s.h3 ? chain().setParagraph().toggleBlockquote().run() : chain().toggleBlockquote().run()) },
      { Icon: SquareCode, title: "Code block", active: s.pre, onPress: () => chain().toggleCodeBlock().run() },
      { Icon: Minus, title: "Divider", onPress: () => chain().setHorizontalRule().run() },
      { Icon: ImagePlus, title: "Image", onPress: () => setPicking(true) },
    ],
    [
      { Icon: Undo2, title: "Undo", disabled: !s.undo, onPress: () => chain().undo().run() },
      { Icon: Redo2, title: "Redo", disabled: !s.redo, onPress: () => chain().redo().run() },
    ],
  ];

  return (
    <div className="sticky top-[var(--adm-top,56px)] z-10 border-b border-border-default bg-bg-page py-2">
      {linking ? (
        <LinkForm editor={editor} href={s.href} onClose={onLinkClose} />
      ) : s.image ? (
        <div className="flex h-48 items-center gap-8">
          <Input
            data-image-description
            aria-label="Image description"
            placeholder="Describe the image for people who can't see it"
            maxLength={300}
            value={s.alt}
            onChange={(e) => editor.commands.updateAttributes("image", { alt: e.target.value })}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || (e.key !== "Enter" && e.key !== "Escape")) return;
              e.preventDefault();
              chain().command(({ tr }) => cursorAfterImage(tr, tr.selection.from)).run();
            }}
            className="min-w-0 flex-1"
          />
          <IconButton label="Delete the image" look="dangerQuiet" onClick={() => chain().deleteSelection().run()}>
            <Trash2 size={18} aria-hidden="true" />
          </IconButton>
        </div>
      ) : (
        <Tools groups={groups} />
      )}
      {picking && (
        <MediaPicker
          title="Add an image"
          onClose={() => setPicking(false)}
          onPick={(image) => {
            setPicking(false);
            insertImage(editor, image);
          }}
        />
      )}
    </div>
  );
}
