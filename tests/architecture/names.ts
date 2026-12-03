/**
 * File names under `src/` and `tests/` (AGENTS.md, Principles): lower-case words joined by dashes, and never a name
 * that says nothing about the file's one job. A name is the part before its first dot.
 */
import path from "node:path";
import type { File, Rule } from "./source.ts";

const GENERIC = ["utils", "helpers", "common", "misc", "index"];
const DASHED = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const nameOf = (file: File): string => path.posix.basename(file.path).split(".")[0]!;
const dashed = (name: string): string =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^A-Za-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

export const genericNames: Rule = ({ src, tests }) =>
  [...src, ...tests]
    .filter((f) => GENERIC.includes(nameOf(f).toLowerCase()))
    .map((f) => `${f.path}: is named "${nameOf(f)}", which says nothing about its one job; name it for that job`);

export const dashedNames: Rule = ({ src, tests }) =>
  [...src, ...tests]
    .filter((f) => !DASHED.test(nameOf(f)))
    .map((f) => `${f.path}: "${nameOf(f)}" is not lower-case words joined by dashes; rename it "${dashed(nameOf(f))}"`);
