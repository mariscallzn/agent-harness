/** No classes under `src/` (decision 0008, AGENTS.md's KISS): plain functions, and objects of functions. */
import { codeLines, typescript, type Rule } from "./source.ts";

/**
 * `class` (not a `.class` property), then anything but a statement's or a key's end up to its body: names, `<T>`,
 * `extends`, `implements`.
 */
const CLASS = /(?<!\.)\bclass\b[^;=(){}:]*\{/;

export const noClasses: Rule = ({ src }) =>
  typescript(src)
    .filter((f) => CLASS.test(codeLines(f.text).lines.join("\n")))
    .map((f) => `${f.path}: declares a class; write plain functions and objects of functions instead (decision 0008)`);
