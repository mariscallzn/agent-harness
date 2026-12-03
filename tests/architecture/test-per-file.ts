/**
 * One test file per source file, at the same path under `tests/` (AGENTS.md, Layout). A file that only declares
 * types (a port, or a domain file with no runtime code) has nothing to run, so it needs none: Node's own type
 * stripper shows it, leaving nothing but whitespace.
 */
import { stripTypeScriptTypes } from "node:module";
import { code, typescript, type Rule } from "./source.ts";

const typesOnly = (text: string): boolean => code(stripTypeScriptTypes(text)).trim() === "";
const mirror = (source: string): string => source.replace(/^src\//, "tests/").replace(/\.ts$/, ".test.ts");

export const testPerFile: Rule = ({ src, tests }) => {
  const have = new Set(tests.map((t) => t.path));
  return typescript(src)
    .filter((f) => !have.has(mirror(f.path)) && !typesOnly(f.text))
    .map(
      (f) =>
        `${f.path}: has no test; write ${mirror(f.path)}, or make it declare types only (import type, export type)`,
    );
};
