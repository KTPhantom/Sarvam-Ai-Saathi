export type Block = { text: string; layout_tag: string; reading_order: number };

// Page furniture and descriptions of pictures are not study notes.
const SKIP = /header|footer|footnote|page-number|folio|image|photograph|advertisement/;

/** Turns the blocks Document AI finds on a page into plain notes, with the first heading as the title. */
export function toNotes(blocks: Block[]): { title: string; text: string } {
  const kept = blocks
    .filter((b) => b.text?.trim() && !SKIP.test(b.layout_tag))
    .sort((a, b) => a.reading_order - b.reading_order)
    .map((b) => ({ tag: b.layout_tag, text: b.layout_tag === "table" ? rows(b.text) : b.text.replace(/\s+/g, " ").trim() }));
  const heading = kept.find((b) => b.tag.includes("title"))?.text ?? "";
  return {
    title: heading.replace(/^[\d.\s]+/, "").slice(0, 120),
    text: kept.map((b) => b.text).join("\n").slice(0, 6000),
  };
}

/** Tables arrive as HTML. One line per row is enough for notes. */
const rows = (html: string) =>
  html
    .split(/<\/tr>/i)
    .map((row) => row.split(/<\/t[dh]>/i).map((cell) => cell.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()))
    .map((cells) => cells.filter(Boolean).join(": "))
    .filter(Boolean)
    .join("\n");
