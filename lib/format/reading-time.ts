const WORDS_PER_MINUTE = 230;

/** Whole minutes to read a post body written in the safe Markdown subset; never less than one. */
export function readingMinutes(body: string): number {
  const text = body
    .replace(/\[([^\]\n]*)\]\([^)\s]*\)/g, "$1") // keep link text, drop the URL
    .replace(/[#>*_\\-]/g, " ");
  const words = text.split(/\s+/).filter(word => /[\p{L}\p{N}]/u.test(word)).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

export function readingTimeLabel(body: string): string {
  return `${readingMinutes(body)} min read`;
}
