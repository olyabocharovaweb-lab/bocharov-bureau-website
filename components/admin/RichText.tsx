"use client";

import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useCallback, useRef, useState, type RefObject } from "react";
import { isMediaUrl, safeHref, type ArticleDoc } from "@/lib/blog/content";
import { isShortcut } from "./EditorData";
import { insertImage, MarkedSelection, Toolbar } from "./EditorToolbar";
import { useUi } from "./Ui";
import { uploadImage } from "./upload";

/** What lib/blog/content.ts keeps inside lists and quotes. Anything else would be on the screen but not in the saved article. */
const nested = "(paragraph | bulletList | orderedList)";
const content: Record<string, string> = { blockquote: `${nested}+`, listItem: `paragraph ${nested}*` };

/** Only what lib/blog/content.ts lets through. */
const extensions = [
  StarterKit.extend({
    addExtensions() {
      return (this.parent?.() ?? []).map((e) => (e.type === "node" && content[e.name] ? e.extend({ content: content[e.name] }) : e));
    },
  }).configure({
    heading: { levels: [2, 3] },
    underline: false,
    link: { openOnClick: false, autolink: true, defaultProtocol: "https", isAllowedUri: (url) => safeHref(url) !== null },
  }),
  Placeholder.configure({ placeholder: "Write the article…" }),
  // Images pasted from other sites are dropped right away: the article keeps only uploaded ones, with their size.
  Image.extend({
    parseHTML: () => [
      { tag: "img[src][width][height]", getAttrs: (el) => (isMediaUrl(el.getAttribute("src")) ? null : false) },
    ],
    addInputRules: () => [],
  }),
  MarkedSelection,
];

/** Word and pages with other heading levels: h1 becomes Heading, h4–h6 Subheading, Word's list paragraphs real lists. */
function tidyPaste(html: string) {
  const { body } = new DOMParser().parseFromString(html.replace(/<(\/?)h1\b/gi, "<$1h2").replace(/<(\/?)h[4-6]\b/gi, "<$1h3"), "text/html");
  for (const p of body.querySelectorAll<HTMLElement>("p[style*='mso-list']")) {
    const marker = p.querySelector("[style*='mso-list:Ignore' i], [style*='mso-list: Ignore' i]");
    if (!marker) continue;
    const tag = /^\s*\w+[.)]/.test(marker.textContent) ? "OL" : "UL";
    marker.remove();
    let list = p.previousElementSibling;
    if (list?.tagName !== tag || !list.hasAttribute("data-word")) {
      list = body.ownerDocument.createElement(tag);
      list.setAttribute("data-word", "");
      p.before(list);
    }
    const item = body.ownerDocument.createElement("li");
    list.append(item);
    item.append(p);
  }
  return body.innerHTML;
}

type Props = {
  /** The newest text: Next hides a page that was left and shows it again, and the editor is then built anew from this. */
  content: ArticleDoc;
  onChange: (doc: ArticleDoc) => void;
  editorRef: RefObject<Editor | null>;
};

export function RichText({ content: doc, onChange, editorRef }: Props) {
  const { toast } = useUi();
  const [linking, setLinking] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const closeLink = useCallback(() => setLinking(false), []);

  const openLink = () => {
    const e = editorRef.current;
    if (!e || e.isActive("image")) return;
    if (e.state.selection.empty && e.isActive("link")) e.commands.extendMarkRange("link");
    setLinking(true);
  };

  /** Image files dropped on the text or pasted from the clipboard */
  const addFiles = (list: FileList | undefined, at?: number) => {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith("image/"));
    if (!files.length) return false;
    toast({ text: files.length === 1 ? "Uploading the image…" : "Uploading the images…" });
    void (async () => {
      for (const [i, file] of files.entries()) {
        try {
          const image = await uploadImage(file);
          const e = editorRef.current;
          if (!e || e.isDestroyed) throw new Error("The post was closed before the image was added. You can find it in Images.");
          // The next ones follow the first
          insertImage(e, image, i === 0 ? at : undefined);
        } catch (e) {
          toast({ bad: true, text: e instanceof Error ? e.message : "The image was not uploaded." });
        }
      }
    })();
    return true;
  };

  const editor = useEditor({
    extensions,
    content: doc,
    immediatelyRender: false,
    onCreate: ({ editor: e }) => void (editorRef.current = e),
    editorProps: {
      attributes: { class: "article min-h-[50dvh] pt-24 pb-120", "aria-label": "Article text", role: "textbox", "aria-multiline": "true" },
      transformPastedHTML: tidyPaste,
      handleKeyDown: (_, e) => {
        // Typing over a selected image would replace it: the letters go into its description
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && editorRef.current?.isActive("image")) {
          box.current?.querySelector<HTMLInputElement>("[data-image-description]")?.focus();
          return false; // the browser types the letter into the field that has the focus now
        }
        if (!isShortcut(e, "K")) return false;
        e.preventDefault();
        openLink();
        return true;
      },
      handlePaste: (_, e) => addFiles(e.clipboardData?.files),
      handleDrop: (view, e, _slice, moved) => !moved && addFiles(e.dataTransfer?.files, view.posAtCoords({ left: e.clientX, top: e.clientY })?.pos),
    },
    onUpdate: ({ editor: e }) => onChange(e.getJSON() as ArticleDoc),
  });
  return (
    <div ref={box} className="w-full">
      {editor && <Toolbar editor={editor} linking={linking} onLink={openLink} onLinkClose={closeLink} />}
      <EditorContent editor={editor} />
    </div>
  );
}
