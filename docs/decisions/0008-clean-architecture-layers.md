# 0008. Clean Architecture: layers, and a test that holds them

- **Status:** accepted (owner, 2026-12-02)

## Context

The owner builds his codebases on Clean Architecture. Most of the harness is pure logic (rules, the preset, body
format, label plans); its edges are GitHub, the file system, the clock and the terminal. Keepsyear's tool was half
there: its rules are pure, but its live check called GitHub directly and its commands mixed orchestration with printing
and exiting.

## Decision

Every part, and `src/core/`, has the same layers:

| Layer | Folder | What it holds | May import |
| --- | --- | --- | --- |
| Domain | `domain/` | Pure types and functions: models, rules, findings, formats | Domain only |
| Ports | `ports/` | The contracts use cases need from the outside world, as TypeScript types | Domain |
| Use cases | `use-cases/` | One file per action; each orchestrates the domain through ports | Domain, ports |
| Adapters | `adapters/` | Ports implemented on real things: GitHub over REST, Node's file system, the system clock | Domain, ports, core adapters |
| CLI | `src/cli/` | The composition root: parses arguments, loads the config, wires adapters into a use case, prints, exits | Anything; nothing imports it |

- "Domain only" means the part's own domain and `src/core/domain/`; the same holds for each layer.
- `src/core/` never imports a part, and a part never imports another part.
- Domain, ports and use cases import no `node:` module and no package. The one exception is `yaml`, which the domain
  uses to write issue forms as text.
- Only the clock adapter reads the time (`Date.now()`, `new Date()` with no argument). Everything else takes a clock.
- Only the CLI touches `process`.
- KISS: no classes, no dependency-injection container, no interactor objects. Ports are types, adapters are plain
  objects of functions, and the wiring happens in one place, the CLI.

**The test that holds it:** `tests/architecture.test.ts` reads every file under `src/`, finds its layer from its
path, and fails on an import, a clock read or a `process` use its layer doesn't allow. It runs inside `npm test`, so CI
holds the rule.

## Consequences

- Use cases are tested with fake ports: no GitHub, file system or clock in a test of the logic.
- Porting Keepsyear's tool means moving its live check behind an issue-tracker port and shrinking its commands to
  wiring in the CLI.
- A part that checks the architecture of *projects* is a separate matter, decided by decision 0001's rule.
