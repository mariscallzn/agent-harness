# 0007. One house preset of issue conventions for every repo

- **Status:** accepted (owner, 2026-12-02)

## Context

The owner wants the same pattern in every repo. Kesi-split and this repo want the same kinds of issue, labels and
checklist formats; each new repo would copy them again, and the copies would drift.

## Decision

The issues part ships the house preset: the kinds, their sections, the label families except `area`, the label style
and the claim, triage and limit values. What it holds is section 6 of [`docs/parts/issues.md`](../parts/issues.md). A
project's config starts from the preset and adds only its own: its areas and any extra kind (kesi-split adds
obligations). The preset's rules are stated once, in that section, and findings link to it; a project doesn't restate
them.

## Consequences

- A change to the house conventions is made once, here, and reaches each repo when it updates the harness.
- The preset is generic: it names no project and no business (decision 0002).
- Changing a kind or a label in the preset can break existing issues in every repo, so it's a new major version
  (decision 0003).
