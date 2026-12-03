/**
 * Holds the layers of decision 0008. Reads every file under `src/`, finds its layer from its path, and fails on an
 * import, a clock read or a `process` use its layer doesn't allow. The same checks run on planted files, so a test
 * shows each rule catches what it should.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";

type File = { path: string; text: string };
type Layer = "domain" | "ports" | "use-cases" | "adapters" | "cli";
/** Where a file sits: its owner (`core`, `part:<name>` or `cli`) and its layer. */
type Place = { owner: string; layer: Layer };

/** What each layer may import, inside its own part or `src/core/`. Adapters may import only core's adapters. */
const MAY_IMPORT: Record<Exclude<Layer, "cli">, Layer[]> = {
  domain: ["domain"],
  ports: ["domain"],
  "use-cases": ["domain", "ports"],
  adapters: ["domain", "ports", "adapters"],
};
/** The packages and `node:` modules each inner layer may import: only `yaml`, in the domain. */
const MAY_USE: Record<string, string[]> = { domain: ["yaml"], ports: [], "use-cases": [] };
const CLOCK_ADAPTER = /^src\/(?:core|parts\/[a-z0-9-]+)\/adapters\/clock\.ts$/;

function placeOf(file: string): Place | null {
  if (file.startsWith("src/cli/")) return { owner: "cli", layer: "cli" };
  const m = /^src\/(core|parts\/([a-z0-9-]+))\/(domain|ports|use-cases|adapters)\//.exec(file);
  if (!m) return null;
  return { owner: m[2] ? `part:${m[2]}` : "core", layer: m[3] as Layer };
}

/** The code without its comments, so a comment that mentions an import, a clock or `process` doesn't count. */
const code = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");

/** Every module a file imports or re-exports, statically or dynamically. */
function importsOf(text: string): string[] {
  const re =
    /^[ \t]*(?:import|export)\b[^;'"]*?\bfrom\s*["']([^"']+)["']|^[ \t]*import\s*["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/gm;
  return [...code(text).matchAll(re)].map((m) => (m[1] ?? m[2] ?? m[3])!);
}

const resolve = (from: string, spec: string): string =>
  path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));

/** Why `file` may not import `spec`, or null when it may. */
function importProblem(file: string, place: Place, spec: string): string | null {
  if (!spec.startsWith(".")) {
    if (place.layer === "cli" || place.layer === "adapters") return null;
    return MAY_USE[place.layer]!.includes(spec) ? null : `the ${place.layer} layer imports no package or node: module`;
  }
  const target = resolve(file, spec);
  const there = placeOf(target);
  if (!there) return `${target} is in no layer`;
  if (there.owner === "cli") return place.owner === "cli" ? null : "nothing imports the CLI";
  if (place.layer === "cli") return null;
  if (place.owner === "core" && there.owner !== "core") return "core imports no part";
  if (there.owner !== "core" && there.owner !== place.owner) return "a part imports no other part";
  if (!MAY_IMPORT[place.layer].includes(there.layer)) return `the ${place.layer} layer may not import ${there.layer}`;
  if (place.layer === "adapters" && there.layer === "adapters" && there.owner !== "core") {
    return "an adapter imports only core's adapters";
  }
  return null;
}

/** Every way the files break the layers, one line each. */
function violations(files: File[]): string[] {
  return files.flatMap(({ path: file, text }) => {
    const place = placeOf(file);
    if (!place) return [`${file}: is in no layer; put it in src/cli/ or a layer of src/core/ or a part`];
    const body = code(text);
    return [
      ...importsOf(text).flatMap((spec) => {
        const why = importProblem(file, place, spec);
        return why ? [`${file}: imports "${spec}": ${why}`] : [];
      }),
      ...(/\bDate\.now\(|\bnew Date\(\s*\)/.test(body) && !CLOCK_ADAPTER.test(file)
        ? [`${file}: reads the clock: only the clock adapter does; take a clock`]
        : []),
      ...(/\bprocess\b/.test(body) && place.layer !== "cli" ? [`${file}: uses process: only the CLI does`] : []),
    ];
  });
}

function sourceFiles(dir: string): File[] {
  return fs.readdirSync(dir, { withFileTypes: true, recursive: true }).flatMap((entry) => {
    if (!entry.isFile() || !entry.name.endsWith(".ts")) return [];
    const full = path.join(entry.parentPath, entry.name);
    return [{ path: path.relative(ROOT, full).split(path.sep).join("/"), text: fs.readFileSync(full, "utf8") }];
  });
}

const ROOT = path.resolve(import.meta.dirname, "..");

test("every file under src/ keeps the layers of decision 0008", () => {
  const files = sourceFiles(path.join(ROOT, "src"));
  assert.ok(files.length > 10, "src/ was read");
  assert.deepEqual(violations(files), []);
});

test("each rule catches a planted file that breaks it", () => {
  const D = "src/parts/issues/domain";
  const planted: File[] = [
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
  assert.deepEqual(violations(planted), [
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
