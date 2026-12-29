"use client";

import Image from "@tiptap/extension-image";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { isMediaUrl, safeHref, type ArticleDoc } from "@/lib/blog/content";
import { Input } from "./fields";
import { uploadImage } from "./upload";

/** Only what lib/blog/content.ts lets through. */
const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    underline: false,
    link: { openOnClick: false, autolink: true, defaultProtocol: "https", isAllowedUri: (url) => safeHref(url) !== null },
  }),
  // Images pasted from other sites are dropped right away: the article keeps only uploaded ones.
  Image.extend({
    parseHTML: () => [{ tag: "img[src]", getAttrs: (el) => (isMediaUrl(el.getAttribute("src")) ? null : false) }],
  }),
];

type Tool = { label: string; title: string; active?: boolean; disabled?: boolean; onPress: () => void };

function ToolButton({ label, title, active, disabled, onPress }: Tool) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      // Keep the text selection while clicking
      onMouseDown={(e) => e.preventDefault()}
      onClick={onPress}
      className={cn("cursor-pointer rounded-sm px-10 py-8 label-s disabled:text-text-tertiary", active ? "bg-bg-inverse text-text-inverse" : "text-text-primary")}
    >
      {label}
    </button>
  );
}

function Toolbar({ editor, onError }: { editor: Editor; onError: (message: string) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [linking, setLinking] = useState(false);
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

  const tools: Tool[] = [
    { label: "H2", title: "Heading", active: s.h2, onPress: () => chain().toggleHeading({ level: 2 }).run() },
    { label: "H3", title: "Subheading", active: s.h3, onPress: () => chain().toggleHeading({ level: 3 }).run() },
    { label: "Bold", title: "Bold", active: s.bold, onPress: () => chain().toggleBold().run() },
    { label: "Italic", title: "Italic", active: s.italic, onPress: () => chain().toggleItalic().run() },
    { label: "Strike", title: "Strikethrough", active: s.strike, onPress: () => chain().toggleStrike().run() },
    { label: "Link", title: "Link", active: s.link || linking, onPress: () => setLinking((v) => !v) },
    { label: "• List", title: "Bulleted list", active: s.bullet, onPress: () => chain().toggleBulletList().run() },
    { label: "1. List", title: "Numbered list", active: s.ordered, onPress: () => chain().toggleOrderedList().run() },
    { label: "Quote", title: "Quote", active: s.quote, onPress: () => chain().toggleBlockquote().run() },
    { label: "Code", title: "Inline code", active: s.code, onPress: () => chain().toggleCode().run() },
    { label: "Code block", title: "Code block", active: s.pre, onPress: () => chain().toggleCodeBlock().run() },
    { label: "Line", title: "Divider", onPress: () => chain().setHorizontalRule().run() },
    { label: "↶", title: "Undo", disabled: !s.undo, onPress: () => chain().undo().run() },
    { label: "↷", title: "Redo", disabled: !s.redo, onPress: () => chain().redo().run() },
  ];

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setUploading(true);
    onError("");
    try {
      const { url, width, height } = await uploadImage(f);
      chain().insertContent({ type: "image", attrs: { src: url, width, height, alt: "" } }).run();
    } catch (e) {
      onError(e instanceof Error ? e.message : "The image was not uploaded.");
    } finally {
      setUploading(false);
    }
  };

  const applyLink = (e: KeyboardEvent<HTMLInputElement>) => {
    const raw = e.currentTarget.value.trim();
    // «example.com/page» → https://example.com/page
    const href = raw && !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(raw) ? `https://${raw}` : raw;
    if (!href) chain().extendMarkRange("link").unsetLink().run();
    else if (!safeHref(href)) return onError("This link can't be used.");
    else if (editor.state.selection.empty && !s.link) chain().insertContent({ type: "text", text: raw, marks: [{ type: "link", attrs: { href } }] }).run();
    else chain().extendMarkRange("link").setLink({ href }).run();
    onError("");
    setLinking(false);
  };

  return (
    <div className="sticky top-0 z-10 flex flex-col gap-8 rounded-md border-b border-border-default bg-bg-page p-8">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-2">
        {tools.map((t) => (
          <ToolButton key={t.title} {...t} />
        ))}
        <ToolButton label={uploading ? "Uploading…" : "Image"} title="Add an image" disabled={uploading} onPress={() => file.current?.click()} />
      </div>
      {linking && (
        <Input
          autoFocus
          aria-label="Link address"
          placeholder="https://… — Enter to apply, empty to remove"
          defaultValue={s.href}
          onKeyDown={(e) => {
            if (e.key === "Escape") setLinking(false);
            if (e.key === "Enter") {
              e.preventDefault();
              applyLink(e);
            }
          }}
        />
      )}
      {s.image && (
        <Input
          aria-label="Image description"
          placeholder="Describe the image for people who can't see it"
          value={s.alt}
          onChange={(e) => editor.commands.updateAttributes("image", { alt: e.target.value })}
        />
      )}
      <input
        ref={file}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(e) => {
          void onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

export function RichText({ initial, onChange, onError }: { initial: ArticleDoc; onChange: (doc: unknown) => void; onError: (message: string) => void }) {
  const editor = useEditor({
    extensions,
    content: initial,
    immediatelyRender: false,
    editorProps: { attributes: { class: "article min-h-svh p-20 outline-none", "aria-label": "Article text", role: "textbox", "aria-multiline": "true" } },
    onUpdate: ({ editor: e }) => onChange(e.getJSON()),
  });
  return (
    <div className="w-full rounded-md border border-border-strong">
      {editor && <Toolbar editor={editor} onError={onError} />}
      <EditorContent editor={editor} />
    </div>
  );
}
