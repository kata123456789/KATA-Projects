/**
 * A deliberately small Markdown subset for admin-written posts. It produces a
 * plain data tree rendered by React, so no author text is ever injected as HTML.
 *
 * Supported: "## " / "### " headings, paragraphs (blank-line separated; single
 * newlines are line breaks), "- " or "* " bullet lists, "1. " numbered lists,
 * "> " quotes, **bold**, *italic*, and [text](https://… | mailto:… | /path) links.
 */

export type Inline =
  | { type: "text"; text: string }
  | { type: "strong"; children: Inline[] }
  | { type: "em"; children: Inline[] }
  | { type: "link"; href: string; external: boolean; children: Inline[] }
  | { type: "break" };

export type Block =
  | { type: "heading"; level: 2 | 3; children: Inline[] }
  | { type: "paragraph"; children: Inline[] }
  | { type: "list"; ordered: boolean; items: Inline[][] }
  | { type: "quote"; children: Inline[] };

/** Accept only https, mailto and site-relative links. Anything else renders as text. */
export function safeHref(raw: string): { href: string; external: boolean } | null {
  const value = raw.trim();
  if (value.startsWith("/") && !value.startsWith("//") && !/[\\\s\u0000-\u001f]/.test(value)) return { href: value, external: false };
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(value)) return { href: value, external: true };
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return { href: url.toString(), external: true };
  } catch {
    return null;
  }
}

export function parseInline(source: string): Inline[] {
  const out: Inline[] = [];
  let text = "";
  const flush = () => { if (text) { out.push({ type: "text", text }); text = ""; } };
  let i = 0;
  while (i < source.length) {
    const rest = source.slice(i);
    if (source[i] === "\n") { flush(); out.push({ type: "break" }); i += 1; continue; }
    if (source[i] === "\\" && i + 1 < source.length && "\\*[]()_#->".includes(source[i + 1])) { text += source[i + 1]; i += 2; continue; }
    const link = /^\[([^\]\n]+)\]\(([^)\s]+)\)/.exec(rest);
    if (link) {
      const target = safeHref(link[2]);
      flush();
      if (target) out.push({ type: "link", ...target, children: parseInline(link[1]) });
      else out.push(...parseInline(link[1]));
      i += link[0].length;
      continue;
    }
    const strong = /^\*\*([^*\n](?:[^\n]*?[^*\n])?)\*\*/.exec(rest);
    if (strong) { flush(); out.push({ type: "strong", children: parseInline(strong[1]) }); i += strong[0].length; continue; }
    const em = /^\*([^*\s](?:[^*\n]*?[^*\s])?)\*/.exec(rest);
    if (em) { flush(); out.push({ type: "em", children: parseInline(em[1]) }); i += em[0].length; continue; }
    text += source[i];
    i += 1;
  }
  flush();
  return out;
}

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let quote: string[] = [];

  const flushParagraph = () => { if (paragraph.length) { blocks.push({ type: "paragraph", children: parseInline(paragraph.join("\n")) }); paragraph = []; } };
  const flushList = () => { if (list) { blocks.push({ type: "list", ordered: list.ordered, items: list.items.map(parseInline) }); list = null; } };
  const flushQuote = () => { if (quote.length) { blocks.push({ type: "quote", children: parseInline(quote.join("\n")) }); quote = []; } };
  const flushAll = () => { flushParagraph(); flushList(); flushQuote(); };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) { flushAll(); continue; }
    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    if (heading) { flushAll(); blocks.push({ type: "heading", level: heading[1].length as 2 | 3, children: parseInline(heading[2].trim()) }); continue; }
    const bullet = /^\s*[-*]\s+(.+)$/.exec(line);
    const numbered = /^\s*\d{1,3}[.)]\s+(.+)$/.exec(line);
    if (bullet || numbered) {
      const ordered = !!numbered;
      flushParagraph(); flushQuote();
      if (list && list.ordered !== ordered) flushList();
      list ??= { ordered, items: [] };
      list.items.push((bullet ?? numbered)![1].trim());
      continue;
    }
    const quoted = /^>\s?(.*)$/.exec(line);
    if (quoted) { flushParagraph(); flushList(); quote.push(quoted[1]); continue; }
    if (list) {
      // An indented continuation line belongs to the previous list item.
      if (/^\s{2,}\S/.test(raw)) { list.items[list.items.length - 1] += ` ${line.trim()}`; continue; }
      flushList();
    }
    flushQuote();
    paragraph.push(line.trim());
  }
  flushAll();
  return blocks;
}

/** Plain-text excerpt helper (e.g. for metadata) that drops Markdown markers. */
export function plainText(source: string, max = 200) {
  const text = source.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/[#>*_`]/g, "").replace(/^\s*(?:[-*]|\d+[.)])\s+/gm, "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}
