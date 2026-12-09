import Link from "next/link";
import type { ReactNode } from "react";
import { parseMarkdown, type Inline } from "@/lib/editorial/markdown";

function renderInline(nodes: Inline[], keyPrefix = ""): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}${index}`;
    if (node.type === "text") return node.text;
    if (node.type === "break") return <br key={key} />;
    if (node.type === "strong") return <strong key={key}>{renderInline(node.children, `${key}-`)}</strong>;
    if (node.type === "em") return <em key={key}>{renderInline(node.children, `${key}-`)}</em>;
    return node.external
      ? <a key={key} href={node.href} rel="noopener noreferrer nofollow" target={node.href.startsWith("mailto:") ? undefined : "_blank"}>{renderInline(node.children, `${key}-`)}</a>
      : <Link key={key} href={node.href}>{renderInline(node.children, `${key}-`)}</Link>;
  });
}

/** Renders admin-authored Markdown as React elements; no HTML from the source is trusted. */
export function RichText({ source, className = "editorial-body" }: { source: string; className?: string }) {
  const blocks = parseMarkdown(source);
  return <div className={className}>
    {blocks.map((block, index) => {
      if (block.type === "heading") return block.level === 2 ? <h2 key={index}>{renderInline(block.children)}</h2> : <h3 key={index}>{renderInline(block.children)}</h3>;
      if (block.type === "list") {
        const items = block.items.map((item, itemIndex) => <li key={itemIndex}>{renderInline(item)}</li>);
        return block.ordered ? <ol key={index}>{items}</ol> : <ul key={index}>{items}</ul>;
      }
      if (block.type === "quote") return <blockquote key={index}><p>{renderInline(block.children)}</p></blockquote>;
      return <p key={index}>{renderInline(block.children)}</p>;
    })}
  </div>;
}
