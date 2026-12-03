/**
 * The repo's source as the architecture rules read it: the files under `src/` and `tests/`, their code without
 * comments, and their lines with strings blanked out. Also the shape of a rule.
 */
import fs from "node:fs";
import path from "node:path";

export type File = { path: string; text: string };
/** The files under `src/` and `tests/`, by repo path, hidden files left out. */
export type Tree = { src: File[]; tests: File[] };
/** A rule: every way the tree breaks it, one line each naming the file, the rule and the fix. */
export type Rule = (tree: Tree) => string[];

/** The text with its comments blanked out, every line kept in place, so a comment counts as nothing. */
export const code = (text: string): string =>
  text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " ")).replace(/(^|\s)\/\/.*$/gm, "$1");

/**
 * The code's lines with every string's and template's contents blanked out, and for each line whether it starts
 * inside a template literal, where its indentation means nothing.
 */
export function codeLines(text: string): { lines: string[]; inTemplate: boolean[] } {
  const lines: string[] = [];
  const inTemplate = [false];
  let line = "";
  let quote: string | null = null;
  const chars = [...code(text)];
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]!;
    if (c === "\n") {
      lines.push(line);
      line = "";
      if (quote !== "`") quote = null;
      inTemplate.push(quote === "`");
    } else if (quote === null) {
      if (c === "'" || c === '"' || c === "`") quote = c;
      line += c;
    } else if (c === "\\") {
      line += "  ";
      i++;
    } else {
      line += c === quote ? c : " ";
      if (c === quote) quote = null;
    }
  }
  lines.push(line);
  return { lines, inTemplate };
}

function filesUnder(root: string, dir: string): File[] {
  return fs.readdirSync(path.join(root, dir), { withFileTypes: true, recursive: true }).flatMap((entry) => {
    const full = path.join(entry.parentPath, entry.name);
    const rel = path.relative(root, full).split(path.sep).join("/");
    if (!entry.isFile() || rel.split("/").some((part) => part.startsWith("."))) return [];
    return [{ path: rel, text: fs.readFileSync(full, "utf8") }];
  });
}

export const readTree = (root: string): Tree => ({ src: filesUnder(root, "src"), tests: filesUnder(root, "tests") });

/** The TypeScript files of a list. */
export const typescript = (files: File[]): File[] => files.filter((f) => f.path.endsWith(".ts"));
