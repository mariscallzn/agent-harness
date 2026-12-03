# 0005. Node 24, TypeScript Node can run as is, and Node's own test runner

- **Status:** accepted (owner, 2026-12-02)

## Decision

- Node 24 or later (`engines` in `package.json`). Node 20 gets no security fixes since 2026-04-30.
- Source in TypeScript with only erasable syntax (`erasableSyntaxOnly` in `tsconfig.json`): no enums, namespaces or
  parameter properties, so Node runs it without a build step while working in this repo. Imports name the `.ts` file.
- Tests run with `node --test`; types are checked with `tsc --noEmit`; formatting is Prettier at 120 columns.
- No dependency without a need a test shows. Same versions as keepsyear-agent's harness, which this code comes from.
