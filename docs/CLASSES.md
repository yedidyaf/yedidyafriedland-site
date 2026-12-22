# כיתות - Classes

A class page (`/class/<id>/`) shows a school class only the topics it has already
learned, with the current topic first, plus a mixed review set over all of them.
Each class is one small YAML file in `content/classes/<id>.yaml`.

## The class file

```yaml
id: yod                      # URL: /class/yod/ ; must equal the file name
title_he: כיתה י׳
title_en: Grade 10
lang: csharp                 # language id from content/languages.yaml
description_he: ...          # 1-2 Hebrew sentences under the title
topics:                      # learned topics in TEACHING order; the LAST one is the current topic
  - basics/variables
  - basics/operators
  - control-flow/conditions
  - ref: control-flow/loops  # <- current topic; an entry may carry the class's own summary
    summary_he: for ו-while, מונה וצובר, לולאה עם זקיף...
note_he: מבחן על תנאים ולולאות בשבוע הבא.   # optional, shown as a note; remove when stale
exclude: [do-while, char]    # features not learned yet (src/lib/concepts.ts); hidden from the class
updated: 2026-12-16          # date of the last update, YYYY-MM-DD
```

Current classes: `tet` (כיתה ט׳), `yod` (כיתה י׳), `yud-alef` (כיתה יא׳). The class list
shows them by grade, youngest first. Each class has its own thread in the project, and its
`exclude` list comes only from that thread and its files.

Every entry is `<chapter>/<topic>` from `content/<lang>/language.yaml`. The validator
(`npm run validate`) fails on an unknown topic, a duplicate, or an id that does not
match the file name. The teaching order may differ from the site's chapter order.

## Updating a class when the teacher prepares a lesson

When yedidya prepares a lesson, worksheet, quiz or exam for a class:

1. **Find the topic** in `content/<lang>/language.yaml` that the material teaches.
2. **Move the class:** if the topic is not in the class's `topics` yet, append it
   (it becomes the current topic). If it is already there but is not last, move it to the
   end only if the class is going back to it as its main subject. Update `updated`,
   and update or remove `note_he` (e.g. an upcoming exam).
3. **Add practice questions** to that topic's file, matched to the material:
   same patterns, same kind of code (e.g. sentinel loops, digit decomposition), never the
   same numbers as the worksheet so the site does not hand out the answers.
   - Follow `docs/CONTENT_GUIDE.md` exactly: Bagrut scope, topic-order rule, new ids
     continue after the last id in the file (never renumber or reuse).
   - A topic that a class is learning should grow toward a bank of 40-50 questions
     with every type: `output` (also with `input`), `bug`, `single`, `truefalse`,
     `order`, and `cleaner` where natural.
   - Stay inside what the class's own materials (its thread and files) teach, in the
     class's words (e.g. "לולאה עם זקיף", "פירוק מספר לספרות", "מונה וצובר", "דגל").
     Features the class has not learned go in the class's `exclude` list (ids in
     `src/lib/concepts.ts`: else-if, nested-if, do-while, switch, break-continue, foreach, char, string,
     string-methods, const, math, int-limits, increment-expression, other-numeric-types,
     convert, try-parse, composite-format, null-value, 2d-arrays, array-param,
     counting-array, sorting; add a new id there when a class lacks something else); questions that use them are hidden from the class page and its
     practice sets automatically. Remove an id from `exclude` once the class learns it.
   - A complete program that reads input (bug, cleaner, order questions) prints a prompt
     before every `Console.ReadLine()`, e.g. `Console.WriteLine("Enter a grade:");`, as the
     teacher requires in class. Trace questions (`output` with `input`) follow the class's
     exam style and read without prompts, so the printed output stays short.
   - If the material needs a concept that no topic covers, add it to the closest
     topic's `summary_he` only if it fits the Bagrut scope; otherwise ask yedidya.
4. **Check:** `npm run validate -- --strict`, `npm run verify:csharp` (needs .NET 8;
   on Ubuntu `sudo apt-get install -y dotnet-sdk-8.0`), `npm run check`, `npm test`,
   `npm run build`, `npm run e2e`.
5. **Open a PR** and merge it once checks pass (project rule). Vercel deploys `main`.

## Adding a new class

Copy an existing file, choose a short lowercase id (`yod-2`, `yud-alef-3`), list the
topics the class has learned so far, and add a link to it in the PR description.
The class appears automatically on `/class/` and in the sitemap.
