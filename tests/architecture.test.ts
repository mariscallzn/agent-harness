/**
 * Holds the layers of decision 0008 and the principles of AGENTS.md. Reads every file under `src/` and `tests/`, and
 * fails on each way one breaks a rule: an import, clock read or `process` use its layer doesn't allow, a source file
 * with no test, a generic or badly cased file name, a function over 60 lines, or a class. Each rule lives in its own
 * file under `tests/architecture/`; a new rule is added to the list below. The same rules run on planted files, so a
 * test shows each catches what it should.
 */
import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { noClasses } from "./architecture/classes.ts";
import { functionLength, functionLengths } from "./architecture/function-length.ts";
import { layers } from "./architecture/layers.ts";
import { dashedNames, genericNames } from "./architecture/names.ts";
import { readTree, type File, type Rule, type Tree } from "./architecture/source.ts";
import { testPerFile } from "./architecture/test-per-file.ts";

const RULES: Rule[] = [layers, testPerFile, genericNames, dashedNames, functionLength, noClasses];
const ROOT = path.resolve(import.meta.dirname, "..");
const planted = (src: File[], tests: File[] = []): Tree => ({ src, tests });
const lines = (n: number, indent = "  "): string => Array.from({ length: n }, (_, i) => `${indent}x${i}();`).join("\n");

test("every file under src/ and tests/ keeps every rule", () => {
  const tree = readTree(ROOT);
  assert.ok(tree.src.length > 10 && tree.tests.length > 10, "src/ and tests/ were read");
  assert.deepEqual(
    RULES.flatMap((rule) => rule(tree)),
    [],
  );
});

test("layers: each rule of decision 0008 catches a planted file that breaks it", () => {
  const D = "src/parts/issues/domain";
  const files: File[] = [
    { path: `${D}/a.ts`, text: 'import fs from "node:fs";\nimport { x } from "../use-cases/b.ts";' },
    {
      path: `${D}/b.ts`,
      text: 'import { stringify } from "yaml";\nimport type { C } from "../../../core/domain/c.ts";',
    },
    {
      path: `${D}/c.ts`,
      text: "// Date.now() and process.env in a comment don't count\nexport const t = new Date(0);",
    },
    { path: `${D}/d.ts`, text: "export const now = () => Date.now();" },
    { path: "src/parts/issues/ports/p.ts", text: 'import type { G } from "../adapters/github.ts";' },
    {
      path: "src/parts/issues/use-cases/u.ts",
      text: 'import { x } from "../../../cli/main.ts";\nconst e = process.env;',
    },
    {
      path: "src/parts/issues/adapters/a.ts",
      text: 'import { y } from "../../hooks/domain/y.ts";\nimport { z } from "./b.ts";',
    },
    {
      path: "src/parts/issues/adapters/b.ts",
      text: 'import { c } from "../../../core/adapters/clock.ts";\nconst n = new Date();',
    },
    { path: "src/core/adapters/clock.ts", text: "export const now = (): Date => new Date();" },
    { path: "src/core/domain/c.ts", text: 'export { x } from "../../parts/issues/domain/a.ts";' },
    { path: "src/cli/main.ts", text: 'import process from "node:process";\nconst c = await import("../x/y.ts");' },
    { path: "src/index.ts", text: "export {};" },
  ];
  assert.deepEqual(layers(planted(files)), [
    `${D}/a.ts: imports "node:fs": the domain layer imports no package or node: module`,
    `${D}/a.ts: imports "../use-cases/b.ts": the domain layer may not import use-cases`,
    `${D}/d.ts: reads the clock: only the clock adapter does; take a clock`,
    'src/parts/issues/ports/p.ts: imports "../adapters/github.ts": the ports layer may not import adapters',
    'src/parts/issues/use-cases/u.ts: imports "../../../cli/main.ts": nothing imports the CLI',
    "src/parts/issues/use-cases/u.ts: uses process: only the CLI does",
    'src/parts/issues/adapters/a.ts: imports "../../hooks/domain/y.ts": a part imports no other part',
    'src/parts/issues/adapters/a.ts: imports "./b.ts": an adapter imports only core\'s adapters',
    "src/parts/issues/adapters/b.ts: reads the clock: only the clock adapter does; take a clock",
    'src/core/domain/c.ts: imports "../../parts/issues/domain/a.ts": core imports no part',
    'src/cli/main.ts: imports "../x/y.ts": src/x/y.ts is in no layer',
    "src/index.ts: is in no layer; put it in src/cli/ or a layer of src/core/ or a part",
  ]);
});

test("a source file needs a test at its mirror path, unless it only declares types", () => {
  const D = "src/parts/issues/domain";
  const tree = planted(
    [
      { path: `${D}/tested.ts`, text: "export const one = 1;" },
      { path: `${D}/untested.ts`, text: "export const two = 2;" },
      {
        path: `${D}/shapes.ts`,
        text: '/** A shape. */\nimport type { X } from "./x.ts";\nexport type Y = X & { z: 1 };',
      },
      { path: "src/parts/issues/ports/store.ts", text: "export type Store = { read(): string };" },
      { path: "src/cli/main.ts", text: "// one line of code\nconsole.log(1);" },
    ],
    [{ path: "tests/parts/issues/domain/tested.test.ts", text: "" }],
  );
  assert.deepEqual(testPerFile(tree), [
    `${D}/untested.ts: has no test; write tests/parts/issues/domain/untested.test.ts, or make it declare types only (import type, export type)`,
    "src/cli/main.ts: has no test; write tests/cli/main.test.ts, or make it declare types only (import type, export type)",
  ]);
});

test("no file under src/ or tests/ has a generic name, and every name is lower-case words joined by dashes", () => {
  const tree = planted(
    [
      { path: "src/parts/issues/domain/utils.ts", text: "" },
      { path: "src/parts/issues/domain/labelPlan.ts", text: "" },
      { path: "src/cli/index.ts", text: "" },
      { path: "src/parts/issues/domain/label-plan.ts", text: "" },
    ],
    [
      { path: "tests/fixtures/Helpers.ts", text: "" },
      { path: "tests/parts/issues/domain/label_plan.test.ts", text: "" },
      { path: "tests/parts/issues/domain/label-plan.test.ts", text: "" },
    ],
  );
  assert.deepEqual(genericNames(tree), [
    'src/parts/issues/domain/utils.ts: is named "utils", which says nothing about its one job; name it for that job',
    'src/cli/index.ts: is named "index", which says nothing about its one job; name it for that job',
    'tests/fixtures/Helpers.ts: is named "Helpers", which says nothing about its one job; name it for that job',
  ]);
  assert.deepEqual(dashedNames(tree), [
    'src/parts/issues/domain/labelPlan.ts: "labelPlan" is not lower-case words joined by dashes; rename it "label-plan"',
    'tests/fixtures/Helpers.ts: "Helpers" is not lower-case words joined by dashes; rename it "helpers"',
    'tests/parts/issues/domain/label_plan.test.ts: "label_plan" is not lower-case words joined by dashes; rename it "label-plan"',
  ]);
});

test("a function under src/ runs 60 lines at most, however it's written", () => {
  const text = [
    `export function sixty() {\n${lines(58)}\n}`,
    `export function sixtyOne() {\n${lines(59)}\n}`,
    `export function wrapped(\n  a: string,\n  b: string,\n): string {\n${lines(57)}\n}`,
    `export const arrow = (a: string) =>\n  call(a, () => {\n${lines(58, "    ")}\n  });`,
    "export const story = () => `\nnot indented, but inside a template\n` + more();",
    `const DATA = [\n${lines(70)}\n];`,
  ].join("\n\n");
  assert.deepEqual(functionLengths(text), [
    { line: 1, lines: 60 },
    { line: 62, lines: 61 },
    { line: 124, lines: 62 },
    { line: 187, lines: 61 },
    { line: 188, lines: 60 },
    { line: 249, lines: 3 },
  ]);
  const file = "src/parts/issues/domain/long.ts";
  assert.deepEqual(functionLength(planted([{ path: file, text }])), [
    `${file}:62: a function runs 61 lines, over 60; split it into functions with one job each`,
    `${file}:124: a function runs 62 lines, over 60; split it into functions with one job each`,
    `${file}:187: a function runs 61 lines, over 60; split it into functions with one job each`,
  ]);
});

test("no file under src/ declares a class; the word in a comment, a string or a property doesn't count", () => {
  const D = "src/parts/issues/domain";
  const tree = planted([
    { path: `${D}/a.ts`, text: "export class Store {\n  read() {}\n}" },
    { path: `${D}/b.ts`, text: "export const S = class extends Base {};" },
    {
      path: `${D}/c.ts`,
      text: '// no class here\nexport const s = "a class { of its own }";\nexport const classy = 1;',
    },
    { path: `${D}/d.ts`, text: "export const f = (a: A) => g(a.class, { deep: true }) ?? a.class ?? {};" },
  ]);
  assert.deepEqual(noClasses(tree), [
    `${D}/a.ts: declares a class; write plain functions and objects of functions instead (decision 0008)`,
    `${D}/b.ts: declares a class; write plain functions and objects of functions instead (decision 0008)`,
  ]);
});

test("a function's length holds for wrapped signatures, object methods and getters, but not for types", () => {
  const body = (n: number, indent = "  "): string => lines(n, indent);
  const text = [
    `export function destructured({\n  alpha,\n  beta,\n}: Options): string {\n${body(60)}\n}`,
    `export function generic<\n  T,\n>(a: T): T {\n${body(60)}\n}`,
    `export const tracker = {\n  async create(\n    a: string,\n  ): Promise<void> {\n${body(60, "    ")}\n  },\n  get value() {\n${body(3, "    ")}\n  },\n};`,
    `export const HANDLERS: Record<string, (a: string) => string> = {\n${body(65)}\n};`,
    `export function curried(\n  alpha: string,\n): (x: string) => string {\n${body(60)}\n}`,
    `export const chained = first(() => {\n${body(10)}\n}).then((x) => {\n${body(10)}\n});`,
  ].join("\n\n");
  assert.deepEqual(
    functionLengths(text).map((f) => f.lines),
    // Destructured, generic, the wrapped method, the getter, the curried one, then each chained function on its own;
    // neither the object of methods nor the typed table is a function.
    [65, 64, 64, 5, 64, 12, 12],
  );
});

test("a comment opener in a string, or a backtick or slash in a regex, hides no code from the rules", () => {
  const D = "src/parts/issues/domain";
  const hidden = 'import fs from "node:fs";\nexport class Store {}';
  const tree = planted([
    { path: `${D}/glob.ts`, text: `export const GLOB = "docs/*.md";\n${hidden}\n/** a comment */` },
    { path: `${D}/fence.ts`, text: `export const parts = (s: string) => s.split(/\`\`\`/);\n${hidden}` },
    { path: `${D}/slash.ts`, text: `export const path = /[^/]+\\/x/;\n${hidden}` },
    {
      path: `${D}/nested.ts`,
      text: "export const t = (xs: string[]) => `a ${xs.map((x) => `it's ${x}`)}\nb`;\n" + hidden,
    },
    { path: `${D}/kinds.ts`, text: "export class A implements B {}\nexport class C<T> {}" },
  ]);
  const files = (rule: Rule): string[] => rule(tree).map((v) => v.split(":")[0]!);
  assert.deepEqual(files(layers), [`${D}/glob.ts`, `${D}/fence.ts`, `${D}/slash.ts`, `${D}/nested.ts`]);
  assert.deepEqual(files(noClasses), [
    `${D}/glob.ts`,
    `${D}/fence.ts`,
    `${D}/slash.ts`,
    `${D}/nested.ts`,
    `${D}/kinds.ts`,
  ]);
});
