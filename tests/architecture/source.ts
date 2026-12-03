/**
 * The repo's source as the architecture rules read it: the files under `src/` and `tests/`, and their code read in
 * one pass that knows comments, strings, templates (nested ones too) and regex literals apart, so a `/*` in a string or
 * a backtick in a regex can't hide code from a rule. Also the shape of a rule.
 */
import fs from "node:fs";
import path from "node:path";

export type File = { path: string; text: string };
/** The files under `src/` and `tests/`, by repo path, hidden files left out. */
export type Tree = { src: File[]; tests: File[] };
/** A rule: every way the tree breaks it, one line each naming the file, the rule and the fix. */
export type Rule = (tree: Tree) => string[];

type Mode = "code" | "line-comment" | "block-comment" | "'" | '"' | "`" | "regex";
/**
 * One pass's state. `stack`: for each open `${`, the braces opened inside it; `tail`: the code read so far;
 * `inClass`: inside a regex's `[…]`, where `/` doesn't end it.
 */
type Scan = {
  out: string;
  mode: Mode;
  stack: number[];
  tail: string;
  inClass: boolean;
  blankStrings: boolean;
  inTemplate: boolean[];
};

/** A `/` starts a regex literal, not a division, after an operator, an opening bracket or one of these words. */
const REGEX_AFTER = /(?:^|[(,=:[!&|?{};+\-*%<>~^]|\b(?:return|typeof|case|of|in|void|yield|await))\s*$/;

function inCode(s: Scan, c: string, next: string): number {
  if (c === "/" && next === "/") return ((s.mode = "line-comment"), (s.out += "  "), 2);
  if (c === "/" && next === "*") return ((s.mode = "block-comment"), (s.out += "  "), 2);
  if (c === "/" && REGEX_AFTER.test(s.tail.slice(-12))) s.mode = "regex";
  else if (c === "'" || c === '"' || c === "`") s.mode = c;
  else if (c === "{" && s.stack.length) s.stack[s.stack.length - 1]!++;
  else if (c === "}" && s.stack.length && s.stack.at(-1) === 0) (s.stack.pop(), (s.mode = "`"));
  else if (c === "}" && s.stack.length) s.stack[s.stack.length - 1]!--;
  s.out += c;
  s.tail += c;
  return 1;
}

/** Inside a string, template or regex: its contents, blanked when asked; a backslash escapes the next character. */
function inQuoted(s: Scan, c: string, next: string): number {
  const keep = (text: string): string => (s.blankStrings ? text.replace(/[^\n]/g, " ") : text);
  if (c === "\\") return ((s.out += keep(c + next)), 2);
  if (s.mode === "`" && c === "$" && next === "{") return (s.stack.push(0), (s.mode = "code"), (s.out += "${"), 2);
  if (s.mode === "regex" && (c === "[" || c === "]")) s.inClass = c === "[";
  const closes = s.mode === "regex" ? c === "/" && !s.inClass : c === s.mode;
  if (closes || (c === "\n" && s.mode !== "`")) s.mode = "code";
  s.out += closes ? c : keep(c);
  if (closes) s.tail += `${c}x`;
  return 1;
}

function step(s: Scan, c: string, next: string): number {
  if (s.mode === "code") return inCode(s, c, next);
  if (s.mode === "line-comment" || s.mode === "block-comment") {
    const ends = s.mode === "block-comment" ? c === "*" && next === "/" : c === "\n";
    if (ends) s.mode = "code";
    if (ends && c === "*") return ((s.out += "  "), 2);
    s.out += c === "\n" ? "\n" : " ";
    return 1;
  }
  return inQuoted(s, c, next);
}

/** The text with comments blanked, and with `blankStrings` the contents of strings, templates and regexes too. */
function scan(text: string, blankStrings: boolean): Scan {
  const s: Scan = { out: "", mode: "code", stack: [], tail: "", inClass: false, blankStrings, inTemplate: [false] };
  for (let i = 0; i < text.length;) {
    const before = s.out.length;
    i += step(s, text[i]!, text[i + 1] ?? "");
    for (const ch of s.out.slice(before)) if (ch === "\n") s.inTemplate.push(s.mode === "`");
  }
  return s;
}

/** The text with its comments blanked out, every line kept in place, so a comment counts as nothing. */
export const code = (text: string): string => scan(text, false).out;

/**
 * The code's lines with comments and every string's, template's and regex's contents blanked out, and for each line
 * whether it starts inside a template literal, where its indentation means nothing.
 */
export function codeLines(text: string): { lines: string[]; inTemplate: boolean[] } {
  const s = scan(text, true);
  return { lines: s.out.split("\n"), inTemplate: s.inTemplate };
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
