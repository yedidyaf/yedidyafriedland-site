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
  /** a chain of conditions: if ... else if ... */
  'else-if': { he: 'שרשרת else if', re: /\belse\s+if\b/ },
  /** an if inside the body of another if or else (in code) */
  'nested-if': { he: 'תנאי מקונן', re: null },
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
  convert: { he: 'Convert.ToInt32 ודומיו', re: /\bConvert\.To\w+/ },
  'try-parse': { he: 'int.TryParse', re: /\bTryParse\b/ },
  'composite-format': { he: 'עיצוב פלט ({0}, :F2, ToString("..."))', re: /"[^"\n]*\{\d+(?:,[^}]*)?(?::[^}]*)?\}|\{[^{}\n]*:[A-Za-z]\d*\}|\.ToString\("/ },
  'null-value': { he: 'null', re: /\bnull\b/ },
  /** methods and indexing of strings: s.Length, s[i], s.Substring(...), char.IsDigit(...) */
  'string-methods': { he: 'פעולות על מחרוזות', re: null },
  '2d-arrays': { he: 'מערך דו-ממדי', re: /\w\[,+\]|new\s+\w+\[[^\]\n]*,[^\]\n]*\]/ },
  /** counts[values[i]]++ : an array of counters indexed by the values themselves */
  'counting-array': { he: 'מערך מונים', re: /\w\[\s*\w+\[[^\]]+\]\s*\]\s*(?:\+\+|\+=|--|-=)|מערך מונים|Counting Array/ },
  /** sorting algorithms (bubble / selection / insertion sort, Array.Sort) */
  sorting: { he: 'מיון מערך', re: /\b(?:Bubble|Selection|Insertion) Sort\b|מיון (?:בועות|בחירה|הכנסה)|\bArray\.Sort\b/ },
  /** an array passed to a method or returned from one (Main(string[] args) does not count) */
  'array-param': { he: 'העברת מערך לפונקציה', re: /\bstatic\s+\w+\[\]\s+\w+\s*\(|\bstatic\s+[\w\[\]]+\s+(?!Main\b)\w+\s*\([^)]*\w\[\]/ },
} as const;

export type ConceptId = keyof typeof CONCEPTS;
export const CONCEPT_IDS = Object.keys(CONCEPTS) as ConceptId[];

/** Lines that use ++/-- for their value: everything except `x++;` and the step of a for header. */
function usesIncrementValue(code: string): boolean {
  for (const raw of code.split('\n')) {
    const line = raw.replace(/\/\/.*$/, '').replace(/"(?:[^"\\]|\\.)*"/g, '""').replace(/`/g, '');
    if (!/\+\+|--/.test(line)) continue;
    // a statement of its own: x++; ++x; arr[i]++; counts[v[i]]--; (nothing else on the line uses ++/--)
    const stmt = /^\s*(?:\+\+|--)?\s*([A-Za-z_][\w.]*(?:\[[^;=]*\])?)\s*(?:\+\+|--)?\s*;\s*$/.exec(line);
    if (stmt && !/\+\+|--/.test(stmt[1]) && /\+\+|--/.test(line.replace(stmt[1], ''))) continue;
    const forHead = /^\s*for\s*\((.*);(.*);(.*)\)\s*\{?\s*$/.exec(line);
    if (forHead && !/\+\+|--/.test(forHead[1] + forHead[2])) continue;
    return true;
  }
  return false;
}

/** An `if` statement inside the body of an if / else, with or without braces. */
function usesNestedIf(code: string): boolean {
  const stack: boolean[] = []; // one entry per open `{`: true when it is the body of an if / else
  let bracelessBody = false; // the previous line was an if / else header without `{`
  for (const raw of code.split('\n')) {
    let line = raw.replace(/\/\/.*$/, '').replace(/"(?:[^"\\]|\\.)*"/g, '""').trim();
    if (!line) continue;
    while (line.startsWith('}')) {
      stack.pop();
      line = line.slice(1).trim();
    }
    if (!line) continue;
    const insideCondition = bracelessBody || stack.includes(true);
    const header = /^(?:else\s+)?if\s*\(|^else\b/.test(line);
    if (/^if\s*\(/.test(line) && insideCondition) return true;
    if (line === '{') {
      stack.push(bracelessBody);
      bracelessBody = false;
      continue;
    }
    const opens = (line.match(/\{/g) ?? []).length - (line.match(/\}/g) ?? []).length;
    for (let i = 0; i < opens; i++) stack.push(header);
    // a header whose body follows on the next line (braceless, or `{` on its own line)
    bracelessBody = header && opens <= 0 && !/;\s*$/.test(line);
  }
  return false;
}

const STRING_CALL = /\.(?:Substring|ToUpper|ToLower|IndexOf|LastIndexOf|Contains|Replace|Split|Trim|TrimStart|TrimEnd|StartsWith|EndsWith|CompareTo|ToCharArray|PadLeft|PadRight|Insert|Remove|ToString)\(|\b(?:string|char)\.[A-Z]\w*\(/;

/** s.Length, s[i] on a variable declared as string, or a string method call. */
function usesStringMethods(code: string): boolean {
  if (STRING_CALL.test(code)) return true;
  for (const m of code.matchAll(/\bstring\s+(\w+)/g)) {
    if (new RegExp(`\\b${m[1]}\\s*(?:\\.Length\\b|\\[)`).test(code)) return true;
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
    } else if (id === 'else-if') {
      // explanations of simple if / else may say "two separate ifs, not an else if chain"
      if (re!.test(code) || re!.test(q.prompt)) found.push(id);
    } else if (id === 'nested-if') {
      if (usesNestedIf(code)) found.push(id);
    } else if (id === 'string-methods') {
      if (usesStringMethods(code)) found.push(id);
    } else if (id === 'null-value') {
      // a `null` distractor or an explanation that says "int cannot be null" is fine; code that uses it is not
      if (re!.test(('code' in q && q.code) || '') || (q.type === 'bug' && re!.test(q.fixed ?? ''))) found.push(id);
    } else if (id === 'char' || id === 'other-numeric-types') {
      if (re!.test(code) || /`[^`]*\b(?:char|long|float|decimal|var)\b[^`]*`/.test(q.prompt)) found.push(id);
    } else if (re!.test(text)) found.push(id);
  }
  return found;
}
