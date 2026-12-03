/**
 * An issue's body in the format GitHub's issue forms write: one `### <label>` section per box, in the form's order,
 * and `_No response_` for a box left empty (spec §2). `new` writes it, with a filer line last, and the checks read it
 * back without that line, so an issue reads the same whether a person or the tool made it. Pure.
 */
import type { Section } from "./config.ts";
import { withoutFiler } from "./filer.ts";

export const NO_RESPONSE = "_No response_";

/** The body for these sections, from their values by section id. */
export const renderBody = (sections: Section[], values: Record<string, string>): string =>
  `${sections.map((s) => `### ${s.label}\n\n${values[s.id]?.trim() || NO_RESPONSE}`).join("\n\n")}\n`;

/**
 * The body's sections by label, each text trimmed; `_No response_` reads as empty. Text before the first is dropped,
 * and so is a filer line at the end.
 */
export function parseBody(body: string): Map<string, string> {
  const out = new Map<string, string>();
  let label: string | null = null;
  let lines: string[] = [];
  const close = (): void => {
    const text = lines.join("\n").trim();
    if (label !== null) out.set(label, text === NO_RESPONSE ? "" : text);
  };
  for (const line of withoutFiler(body).replace(/\r\n/g, "\n").split("\n")) {
    const heading = /^### (.+?)\s*$/.exec(line);
    if (!heading) {
      lines.push(line);
      continue;
    }
    close();
    label = heading[1]!;
    lines = [];
  }
  close();
  return out;
}

/** Is a section's text filled in: not empty, and not just the box's prefilled start? */
export const filled = (text: string | undefined, section: Section): boolean =>
  !!text && text !== (section.start ?? "").trim();
