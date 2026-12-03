/**
 * An issue's body in the format GitHub's issue forms write: one `### <label>` section per box, in the form's order,
 * and `_No response_` for a box left empty (spec §2). `new` writes it, with a filer line last, and the checks read it
 * back without that line, so an issue reads the same whether a person or the tool made it. Pure.
 */
import type { Section } from "./config.ts";
export declare const NO_RESPONSE = "_No response_";
/** The body for these sections, from their values by section id. */
export declare const renderBody: (sections: Section[], values: Record<string, string>) => string;
/**
 * The body's sections by label, each text trimmed; `_No response_` reads as empty. Text before the first is dropped,
 * and so is a filer line at the end.
 */
export declare function parseBody(body: string): Map<string, string>;
/** Is a section's text filled in: not empty, and not just the box's prefilled start? */
export declare const filled: (text: string | undefined, section: Section) => boolean;
