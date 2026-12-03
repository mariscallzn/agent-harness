/**
 * What a project gives the issues part: the `issues` section of its `agent-harness.config.ts` (spec §1). Types only;
 * the part reads nothing about a project from anywhere else.
 */
/**
 * One box of a kind's form, and the `### <label>` section of the body it becomes. `start`: the box's prefilled text;
 * `items`: the section is a checklist, each item's text matching `pattern` when one is given; `date`: the section holds
 * one `YYYY-MM-DD` date, and the daily run warns from `warnDays` days before it.
 */
export type Section = {
    id: string;
    label: string;
    about: string;
    required: boolean;
    start?: string;
    items?: true | {
        pattern: RegExp;
    };
    date?: {
        warnDays: number;
    };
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
    sectionFormat: string;
    parent: string;
    title: string;
    secrets: string;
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
    /** What joins a family and a value into a label name: `":"` gives `status:ready`, `": "` gives `status: ready`. */
    labelSeparator?: string;
    /** The kind that groups the others: it has no parent, and every other issue has one parent of this kind. */
    parentKind: string;
    /** Labels outside the families that issues may carry and the label sync never touches; `x*` covers `x…`. */
    protectedLabels?: string[];
    /** A title that matches starts with a prefix. */
    titlePrefix: RegExp;
    /** The project's document that states its issue rules in words, or a link to it (the house preset's). */
    rulesFile: string;
    sentences: Sentences;
    /** Where the generated forms live, and the comment that opens each. */
    forms: {
        folder: string;
        header: string;
    };
    /** The `status` value that marks an issue as taken, and after how many hours without activity a claim is stale. */
    claim: {
        value: string;
        staleHours: number;
    };
    /** The `status` value an agent's own issue gets. */
    triage: string;
    /** How many issues one filer may create on its own in a window of hours. */
    limits: {
        issues: number;
        hours: number;
    };
    /** The project's known-debt file. Default `.github/issues-known-debt.json`. */
    knownDebt?: string;
};
