import Image from "next/image";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { safeHref, type ArticleDoc, type ArticleNode, type Mark } from "@/lib/blog/content";
import { isExternal } from "@/lib/config";

/** Article text column: 776 on desktop, the page width minus padding below. */
const SIZES = "(max-width: 767px) calc(100vw - 40px), (max-width: 839px) calc(100vw - 64px), 776px";

function withMark(mark: Mark, children: ReactNode): ReactNode {
  switch (mark.type) {
    case "bold":
      return <strong className="font-semibold">{children}</strong>;
    case "italic":
      return <em>{children}</em>;
    case "strike":
      return <s>{children}</s>;
    case "code":
      return <code>{children}</code>;
    case "link": {
      // Checked again on output, whatever is in the database.
      const href = safeHref(mark.attrs.href);
      if (!href) return children;
      if (isExternal(href)) {
        return (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        );
      }
      return href.startsWith("/") ? <Link href={href}>{children}</Link> : <a href={href}>{children}</a>;
    }
  }
}

const nodes = (content?: ArticleNode[]) => content?.map((n, i) => <Fragment key={i}>{node(n)}</Fragment>);

function node(n: ArticleNode): ReactNode {
  switch (n.type) {
    case "text":
      return (n.marks ?? []).reduceRight<ReactNode>((acc, m) => withMark(m, acc), n.text);
    case "hardBreak":
      return <br />;
    case "horizontalRule":
      return <hr />;
    case "paragraph":
      return <p>{nodes(n.content)}</p>;
    case "heading":
      return n.attrs.level === 2 ? <h2>{nodes(n.content)}</h2> : <h3>{nodes(n.content)}</h3>;
    case "bulletList":
      return <ul>{nodes(n.content)}</ul>;
    case "orderedList":
      return <ol start={n.attrs.start}>{nodes(n.content)}</ol>;
    case "listItem":
      return <li>{nodes(n.content)}</li>;
    case "blockquote":
      return <blockquote>{nodes(n.content)}</blockquote>;
    case "codeBlock":
      return (
        <pre tabIndex={0}>
          <code>{nodes(n.content)}</code>
        </pre>
      );
    case "image":
      return <Image src={n.attrs.src} alt={n.attrs.alt} width={n.attrs.width} height={n.attrs.height} sizes={SIZES} />;
  }
}

/** Renders the saved document as React elements (no HTML strings). Styles: `.article` in app/globals.css. */
export function ArticleBody({ doc }: { doc: ArticleDoc }) {
  return <div className="article">{nodes(doc.content)}</div>;
}
