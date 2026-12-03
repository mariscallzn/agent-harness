/**
 * Functions under `src/` run 60 lines at most (AGENTS.md, single responsibility). Read from Prettier's layout, which
 * `npm run format:check` holds: a function starts on a line with `function`, `=>` or a method's signature, and runs
 * over every line indented deeper, and over a line at its own indent that closes it (`}`, `)`, `]`). A wrapped
 * signature's `): T {` line carries on into the body. Nested functions count within the one around them, and are
 * also measured on their own.
 */
import { codeLines, typescript, type Rule } from "./source.ts";

const MAX = 60;
const CLOSES = /^\s*[)\]}]/;
const STARTS = [
  /\bfunction\b/,
  /=>/,
  /^\s*(?:async\s+)?(?!(?:if|for|while|switch|catch|with|return)\b)[A-Za-z_$][\w$]*\s*\(.*\)\s*(?::.*)?\{\s*$/,
];
const indentOf = (line: string): number => line.length - line.trimStart().length;

/** The last line of the function that starts on line `start`. */
function lastLine(lines: string[], inTemplate: boolean[], start: number): number {
  const indent = indentOf(lines[start]!);
  let end = start;
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i]!;
    if (!line.trim()) continue;
    if (inTemplate[i] || indentOf(line) > indent) {
      end = i;
      continue;
    }
    if (indentOf(line) !== indent || !CLOSES.test(line)) break;
    end = i;
    if (!/^\s*\).*[{(\[]\s*$|^\s*\).*=>\s*$/.test(line)) break;
  }
  return end;
}

/** Where a function starting on line `i` really starts: a `): T => {` line belongs to the line that opened it. */
function firstLine(lines: string[], i: number): number {
  if (!/^\s*\)/.test(lines[i]!)) return i;
  for (let j = i - 1; j >= 0; j--) {
    if (lines[j]!.trim() && indentOf(lines[j]!) === indentOf(lines[i]!)) return j;
  }
  return i;
}

/** Each function's first line and length, in lines. */
export function functionLengths(text: string): Array<{ line: number; lines: number }> {
  const { lines, inTemplate } = codeLines(text);
  const starts = lines.flatMap((line, i) => (!inTemplate[i] && STARTS.some((s) => s.test(line)) ? [i] : []));
  const firsts = [...new Set(starts.map((i) => firstLine(lines, i)))];
  return firsts.map((first) => ({ line: first + 1, lines: lastLine(lines, inTemplate, first) - first + 1 }));
}

export const functionLength: Rule = ({ src }) =>
  typescript(src).flatMap((f) =>
    functionLengths(f.text)
      .filter((fn) => fn.lines > MAX)
      .map(
        (fn) =>
          `${f.path}:${fn.line}: a function runs ${fn.lines} lines, over ${MAX}; split it into functions with one job each`,
      ),
  );
