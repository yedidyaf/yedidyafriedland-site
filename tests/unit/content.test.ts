import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadClasses, loadContent, ContentError } from '../../src/lib/content';
import { questionConcepts } from '../../src/lib/concepts';
import { inline, bilingual, bidi, plain } from '../../src/lib/text';

describe('content', () => {
  it('loads and validates all content', () => {
    const langs = loadContent();
    expect(langs.map((l) => l.id)).toEqual(['python', 'csharp']);
    for (const l of langs) {
      const blueprint = Object.values(l.simulation.blueprint).reduce((a, b) => a + b, 0);
      expect(blueprint).toBe(l.simulation.questions);
    }
  });
});

describe('classes', () => {
  const langs = loadContent();
  it('loads every class with its current topic last', () => {
    const classes = loadClasses(langs);
    expect(classes.length).toBeGreaterThan(0);
    for (const c of classes) expect(c.topics.at(-1)!.questionCount).toBeGreaterThan(0);
  });
  it('rejects a topic that does not exist', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'classes-'));
    fs.mkdirSync(path.join(dir, 'classes'));
    fs.writeFileSync(
      path.join(dir, 'classes', 'x.yaml'),
      'id: x\ntitle_he: כיתה\ntitle_en: Class\nlang: csharp\ndescription_he: תיאור של הכיתה\ntopics: [basics/nope]\nupdated: 2026-01-01\n',
    );
    expect(() => loadClasses(langs, dir)).toThrow(ContentError);
  });
});

describe('concepts', () => {
  const q = (code: string, extra = {}) => ({ id: 'cs.a.b.001', type: 'output', difficulty: 1, prompt: 'מה יודפס?', explanation: 'הסבר כלשהו לשאלה', code, options: ['1', '2'], answer: 0, ...extra }) as never;
  it('finds do-while, char and string', () => {
    expect(questionConcepts(q('int i = 0;\ndo\n{\n    i++;\n} while (i < 3);'))).toContain('do-while');
    expect(questionConcepts(q("char c = 'a';"))).toContain('char');
    expect(questionConcepts(q('string s = "";'))).toContain('string');
  });
  it('allows ++ as a statement or a for step, not inside an expression', () => {
    expect(questionConcepts(q('for (int i = 0; i < 3; i++)\n{\n    count++;\n}'))).toEqual([]);
    expect(questionConcepts(q('int b = a++ + 1;'))).toContain('increment-expression');
  });
  it('allows indexed ++ as a statement', () => {
    expect(questionConcepts(q('arr[i]++;\ncounts[v[i]]--;'))).not.toContain('increment-expression');
    expect(questionConcepts(q('int x = arr[i++];'))).toContain('increment-expression');
  });
  it('finds string methods, arrays passed to methods, counting arrays and format strings', () => {
    expect(questionConcepts(q('string s = "abc";\nConsole.WriteLine(s.Length);'))).toContain('string-methods');
    expect(questionConcepts(q('int[] a = { 1 };\nConsole.WriteLine(a.Length);'))).not.toContain('string-methods');
    expect(questionConcepts(q('static void Main(string[] args)\n{\n}'))).not.toContain('array-param');
    expect(questionConcepts(q('static int Sum(int[] a)\n{\n    return 0;\n}'))).toContain('array-param');
    expect(questionConcepts(q('counts[values[i]]++;'))).toContain('counting-array');
    expect(questionConcepts(q('Console.WriteLine("{0} + {1}", 1, 2);'))).toContain('composite-format');
    expect(questionConcepts(q('int x = 1;', { options: ['null', '1'] }))).not.toContain('null-value');
    expect(questionConcepts(q('if (a > 1)\n    x = 1;\nelse if (a > 0)\n    x = 2;'))).toContain('else-if');
    expect(questionConcepts(q('if (a > 1)\n    x = 1;\nelse\n    x = 2;'))).not.toContain('else-if');
    expect(questionConcepts(q('if (a > 1)\n{\n    if (b > 1)\n        x = 1;\n}'))).toContain('nested-if');
    expect(questionConcepts(q('if (a > 1)\n    if (b > 1)\n        x = 1;'))).toContain('nested-if');
    expect(questionConcepts(q('if (a > 1) {\n    x = 1;\n} else {\n    if (b > 1) x = 2;\n}'))).toContain('nested-if');
    expect(questionConcepts(q('if (a > 1)\n    x = 1;\nif (b > 1)\n    x = 2;\nelse;\nif (c > 1)\n    x = 3;'))).not.toContain('nested-if');
    expect(questionConcepts(q('if (a > 1)\n{\n    x = 1;\n}\nelse if (b > 1)\n{\n    x = 2;\n}'))).not.toContain('nested-if');
  });
  it('a class hides questions that use what it excluded', () => {
    const yod = loadClasses(loadContent()).find((c) => c.id === 'yod')!;
    const loops = loadContent().find((l) => l.id === 'csharp')!.chapters.find((c) => c.id === 'control-flow')!.topics.find((t) => t.id === 'loops')!;
    expect(yod.topics.at(-1)!.questionCount).toBeLessThan(loops.questions.length);
  });
  it('each class page has enough questions in its current topic', () => {
    for (const c of loadClasses(loadContent())) expect(c.topics.at(-1)!.questionCount, c.id).toBeGreaterThanOrEqual(40);
  });
});

describe('text', () => {
  it('escapes HTML and formats inline code', () => {
    expect(inline('<b> `a<b` **x**')).toBe('&lt;\u2066b\u2069&gt; <code class="ic" dir="ltr">a&lt;b</code> <strong>\u2066x\u2069</strong>');
  });
  it('keeps C# readable in RTL', () => {
    expect(bilingual('סי שארפ', 'C#')).toBe('סי שארפ - \u2066C#\u2069');
  });
  it('isolates Latin runs in Hebrew prose, keeping a final period outside', () => {
    expect(bidi('הבסיס של כל תוכנית C#.')).toBe('הבסיס של כל תוכנית \u2066C#\u2069.');
    expect(bidi('for ו-while, int.Parse')).toBe('\u2066for\u2069 ו-\u2066while\u2069, \u2066int.Parse\u2069');
    expect(bidi(bidi('C# Conventions'))).toBe('\u2066C# Conventions\u2069');
    expect(bidi('a &amp; b &#39;')).toBe('\u2066a\u2069 &amp; \u2066b\u2069 &#39;');
  });
  it('isolates the whole English part of a bilingual title', () => {
    expect(bilingual('מוסכמות C#', 'C# Conventions')).toBe('מוסכמות \u2066C#\u2069 - \u2066C# Conventions\u2069');
    expect(plain(bilingual('מוסכמות C#', 'C# Conventions'))).toBe('מוסכמות C# - C# Conventions');
  });
});

describe('negative numbers', () => {
  it('isolates a minus sign in RTL prose', () => {
    expect(inline('מחזיר -1 כש')).toBe('מחזיר <bdi dir="ltr">-1</bdi> כש');
  });
});

describe('multi-line choice options', () => {
  it('are highlighted as code so line breaks survive', async () => {
    const { clientQuestion } = await import('../../src/lib/build-data');
    const q = { id: 'cs.a.b.001', type: 'single', difficulty: 1, prompt: 'p', explanation: 'e', answer: 1, options: ['if (a) {\n    B();\n}\n', 'if (a)\n{\n    B();\n}\n', 'שום דבר'] } as never;
    const cq = await clientQuestion(q, 'a', 'b', 'csharp');
    expect(cq.optionsHtml?.[0]).toHaveLength(3);
    expect(cq.optionsHtml?.[1]).toHaveLength(4);
    expect(cq.optionsHtml?.[2]).toEqual([]);
  });
});
