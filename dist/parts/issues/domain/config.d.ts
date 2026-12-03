/**
 * What a project gives the issues part: the `issues` section of its `agent-harness.config.ts` (spec §1). Types only;
 * the part reads nothing about a project from anywhere else.
 */
/** One box of a kind's form, and the `### <label>` section of the body it becomes. `start`: the box's prefilled text. */
export type Section = {
    id: string;
    label: string;
    about: string;
    required: boolean;
    start?: string;
};
export type IssueKind = {
    id: string;
    name: string;
    about: string;
    sections: Section[];
};
/** A family of labels. `one`: exactly one per issue; `some`: one or more. */
export type LabelFamily = {
    name: string;
    about: string;
    color: string;
    count: "one" | "some";
    values: Array<{
        value: string;
        about: string;
    }>;
};
/** The sentence of the project's rules file each kind of finding quotes. */
export type Sentences = {
    labels: string;
    sections: string;
    parent: string;
    title: string;
    forms: string;
};
export type IssuesConfig = {
    kinds: IssueKind[];
    /** The family whose values are the kinds: exactly one per issue, its labels made from `kinds`. */
    kindFamily: {
        name: string;
        about: string;
        color: string;
    };
    families: LabelFamily[];
    /** The kind that groups the others: it has no parent, and every other issue has one parent of this kind. */
    parentKind: string;
    /** Labels outside the families that issues may carry and the label sync never touches; `x*` covers `x…`. */
    protectedLabels?: string[];
    /** A title that matches starts with a prefix. */
    titlePrefix: RegExp;
    /** The project's document that states its issue rules in words. */
    rulesFile: string;
    sentences: Sentences;
    /** Where the generated forms live, and the comment that opens each. */
    forms: {
        folder: string;
        header: string;
    };
};
