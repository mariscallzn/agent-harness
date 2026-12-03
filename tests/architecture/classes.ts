/** No classes under `src/` (decision 0008, AGENTS.md's KISS): plain functions, and objects of functions. */
import { codeLines, typescript, type Rule } from "./source.ts";

const CLASS = /\bclass(?:\s+[A-Za-z_$][\w$]*)?(?:\s+extends\b[^{]*)?\s*\{/;

export const noClasses: Rule = ({ src }) =>
  typescript(src)
    .filter((f) => CLASS.test(codeLines(f.text).lines.join("\n")))
    .map((f) => `${f.path}: declares a class; write plain functions and objects of functions instead (decision 0008)`);
