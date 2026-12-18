/** Tiny, safe inline formatter for Hebrew prose: escapes HTML, then `code` and **bold**. */
export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

export function inline(s: string): string {
  const parts = s.split(/(`[^`]+`)/g);
  return parts
    .map((p) => {
      if (p.length > 1 && p.startsWith('`') && p.endsWith('`')) return `<code class="ic" dir="ltr">${escapeHtml(p.slice(1, -1))}</code>`;
      return bidi(escapeHtml(p))
        // negative numbers in Hebrew prose: keep the minus sign on the left of the digits
        .replace(/(^|[\s(])(-\d[\d.,]*)/g, '$1<bdi dir="ltr">$2</bdi>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    })
    .join('');
}

/** Paragraphs separated by blank lines, single newlines become <br>. */
export function prose(s: string): string {
  return s
    .trim()
    .split(/\n\s*\n/)
    .map((para) => `<p>${inline(para).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

const LRI = '\u2066';
const PDI = '\u2069';
/**
 * A run of Latin words inside Hebrew prose: "C#", "int.Parse", "Console.ReadLine()", "C# Conventions".
 * Words joined by spaces, dots or hyphens are one run ("Object-Oriented Programming").
 * Not after "&" (an HTML entity), a word char or "#".
 * A trailing dot stays outside, so a sentence's final period stays at the RTL end.
 */
const LATIN_RUN = /(?<![&\w#])[A-Za-z_][\w#+]*(?:(?:\.| +|-)[A-Za-z_][\w#+]*)*(?:\(\))?/g;

/**
 * Wraps every Latin run in an LTR isolate, so neutral characters at its edges ("#" in C#, "++",
 * a following " - ") can't jump to the other side of the run inside RTL text. Idempotent: marks
 * already in the text are dropped first, then the runs are wrapped again.
 */
export const bidi = (s: string) => plain(s).replace(LATIN_RUN, (m) => `${LRI}${m}${PDI}`);

/** "עברית - English" with the English part isolated as a whole, so "C# - C# Conventions" can't reorder. */
export const bilingual = (he: string, en: string) => (he === en ? bidi(he) : `${bidi(he)} - ${LRI}${plain(en)}${PDI}`);

/** For <title> and meta tags: drops the invisible direction marks, which search results don't need. */
export function plain(s: string): string {
  return s.replace(/[\u200e\u2066-\u2069]/g, '');
}
