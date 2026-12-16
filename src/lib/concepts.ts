/**
 * Language features a question uses, detected from its code, prompt and options.
 * A class (content/classes/<id>.yaml) lists the features it has NOT learned yet in
 * `exclude`, and its page and practice sets leave those questions out, so learners only
 * meet what was taught in class. Pure logic, shared by the build and the browser.
 */
import type { Question } from './schema';

export const CONCEPTS = {
  'do-while': { he: 'לולאת do-while', re: /\bdo\b\s*(?:\{|\n|$)|do-while/m },
  switch: { he: 'משפט switch', re: /\bswitch\b/ },
  'break-continue': { he: 'break ו-continue', re: /\b(?:break|continue)\b/ },
  foreach: { he: 'foreach', re: /\bforeach\b/ },
  char: { he: 'הטיפוס char', re: /\bchar\b|'(?:[^'\\\n]|\\.)'/ },
  string: { he: 'משתנים מטיפוס string', re: /\bstring\b|\.Length\b|\$"|\.Substring\(|\.ToUpper\(|\.ToLower\(/ },
  const: { he: 'קבועים (const)', re: /\bconst\b/ },
  math: { he: 'המחלקה Math', re: /\bMath\./ },
  'int-limits': { he: 'int.MinValue ו-int.MaxValue', re: /\b(?:int|long|double)\.(?:MinValue|MaxValue)\b/ },
  /** ++ / -- whose value is used inside an expression (x++ as a statement or a for step is fine) */
  'increment-expression': { he: '++ ו-- בתוך ביטוי', re: null },
  'other-numeric-types': { he: 'long, float, decimal ו-var', re: /\b(?:long|float|decimal|var|byte|short)\b/ },
} as const;

export type ConceptId = keyof typeof CONCEPTS;
export const CONCEPT_IDS = Object.keys(CONCEPTS) as ConceptId[];

/** Lines that use ++/-- for their value: everything except `x++;` and the step of a for header. */
function usesIncrementValue(code: string): boolean {
  for (const raw of code.split('\n')) {
    const line = raw.replace(/\/\/.*$/, '').replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/`/g, '');
    if (!/\+\+|--/.test(line)) continue;
    if (/^\s*(?:\+\+|--)?\s*[A-Za-z_]\w*\s*(?:\+\+|--)?\s*;\s*$/.test(line)) continue;
    const forHead = /^\s*for\s*\((.*);(.*);(.*)\)\s*\{?\s*$/.exec(line);
    if (forHead && !/\+\+|--/.test(forHead[1] + forHead[2])) continue;
    return true;
  }
  return false;
}

/** All the text a learner reads in a question, explanations included. */
function visibleText(q: Question): string[] {
  const parts: string[] = [q.prompt, q.explanation];
  if ('optionExplanations' in q && q.optionExplanations) parts.push(...Object.values(q.optionExplanations));
  if ('code' in q && q.code) parts.push(q.code);
  if ('options' in q) parts.push(...q.options);
  if (q.type === 'bug' && q.fixed) parts.push(q.fixed);
  if (q.type === 'order') parts.push(q.output);
  return parts;
}

export function questionConcepts(q: Question): ConceptId[] {
  const text = visibleText(q).join('\n');
  // code-ish text only: prompts are Hebrew prose where e.g. "var" cannot appear by accident,
  // but quotes in Hebrew (גרש) look like char literals, so char literals are searched in code only
  const code = [('code' in q && q.code) || '', q.type === 'bug' ? q.fixed ?? '' : '', ...('options' in q ? q.options : [])].join('\n');
  const found: ConceptId[] = [];
  for (const id of CONCEPT_IDS) {
    const re = CONCEPTS[id].re;
    if (id === 'increment-expression') {
      // `count++` in an explanation is just a statement; a prompt about `++x` asks about its value
      if (usesIncrementValue(code) || /`(?:\+\+|--)\w+`|`\w+(?:\+\+|--)`/.test(q.prompt)) found.push(id);
    } else if (id === 'char' || id === 'other-numeric-types') {
      if (re!.test(code) || /`[^`]*\b(?:char|long|float|decimal|var)\b[^`]*`/.test(q.prompt)) found.push(id);
    } else if (re!.test(text)) found.push(id);
  }
  return found;
}
