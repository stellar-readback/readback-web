# Project structure: readback-web

This repo is one Next.js app. It is not an npm package (`private: true`). For the task of each source file, see [ARCHITECTURE.md](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#2-components).

## Tree

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/        Forms for a problem and an idea
│   ├── pull_request_template.md
│   └── workflows/ci.yml       Builds core, then build, types, lint, all tests and browser tests
├── .editorconfig              Text format: UTF-8, LF, two spaces
├── .gitignore                 Files that git ignores
├── AGENTS.md                  Instructions for coding agents
├── CHANGELOG.md               Changes that users can see
├── CLAUDE.md                  Imports AGENTS.md
├── CODE_OF_CONDUCT.md         Rules for the community
├── CONTRIBUTING.md            How to help
├── LICENSE                    Apache-2.0
├── README.md                  What the page does, and what happens with your data
├── ROADMAP.md                 Remaining tasks. Every contribution updates it
├── SECURITY.md                How to report a security problem
├── app/                       Pages. They only select a component
│   ├── layout.tsx             Page title, fonts and frame
│   ├── page.tsx               Check: "/"
│   ├── editor/page.tsx        Label editor: "/editor"
│   ├── learn/page.tsx         Learn: "/learn"
│   ├── globals.css            All colors and layout, light and dark
│   └── icon.svg
├── components/                What a person sees
│   ├── Frame.tsx              Header, language, network, footer
│   ├── Checker.tsx            Text field, question about a hash, examples
│   ├── Result.tsx             The result for a transaction or a permission
│   ├── Call.tsx               One call, and the permission tree
│   ├── Editor.tsx             The label editor
│   ├── Lessons.tsx            The Learn text
│   ├── ClassicOperation.tsx   Scaffold: one explained classic operation
│   ├── Conditions.tsx         Scaffold: fee, memo and limits
│   └── NetworkNote.tsx        Scaffold: the network of a result
├── data/
│   ├── labels.json            Copy of the bundle of readback-labels
│   └── examples.json          Three examples, with recorded contract data
├── docs/
│   ├── Constraints.md         What an agent must not touch in this repo
│   └── project_structure.md   This file
├── eslint.config.js           Lint rules
├── lib/                       Logic with no page elements
│   ├── input.ts               Kind of the pasted text, secrets
│   ├── reader.ts              Joins core, the RPC server and the labels
│   ├── present.ts             Cautions, short addresses, translated values
│   ├── draft.ts               Logic and sample values of the editor
│   ├── label-source.ts        What a review permits the page to say about a contract
│   ├── labels.ts              Access to data/labels.json
│   ├── examples.ts            Access to data/examples.json
│   ├── messages.ts            All text of the page in three languages
│   ├── networks.ts            RPC servers. The security policy uses them
│   ├── settings.ts            Language and network, in browser storage
│   ├── facts.ts               Scaffold: facts about extreme values
│   ├── interfaces.ts          Scaffold: contract interfaces for the editor only
│   └── payer.ts               Scaffold: the account that approves, and the source
├── next.config.ts             Security policy and headers
├── package.json
├── package-lock.json
├── playwright.config.ts       Browser tests: desktop, 320 px, dark
├── scripts/
│   ├── labels.ts              Copies the bundle to data/labels.json
│   └── examples.ts            Makes data/examples.json from mainnet
├── tests/
│   ├── e2e/                   Browser tests
│   ├── helpers/page.ts        A page with a fake network
│   ├── integration/           Labels, examples and messages with core
│   └── unit/                  Input, cautions, rules for the source files
├── tsconfig.json              Types. "@/" is the root of the repo
└── vitest.config.ts           Two test projects: unit and integration
```

## Files that a command makes

Do not edit these by hand.

| Path | Made by | In git |
|---|---|---|
| `data/labels.json` | `npm run bundle` in `readback-labels`, then `npm run labels` here | Yes |
| `data/examples.json` | `npm run examples`. It reads from mainnet | Yes |
| `.next/`, `next-env.d.ts` | `npm run build` or `npm run dev` | No |
| `test-results/` | `npm run test:e2e`, for a failed test | No |
| `node_modules/` | `npm ci` | No |
| `package-lock.json` | `npm install` | Yes |

## Where new things go

| New thing | Place |
|---|---|
| A page | `app/<name>/page.tsx`, with a component in `components/` and a link in `components/Frame.tsx`. Ask first |
| A part of a page | `components/` |
| Logic without page elements | `lib/` |
| A text | `lib/messages.ts`, in English, Spanish and French |
| A network or an RPC server | `lib/networks.ts`. Ask first |
| A color or a layout rule | `app/globals.css` |
| A caution | `gaps` in `lib/present.ts`, with a test in `tests/unit/cautions.test.tsx` |
| A label or a phrase of a contract | `readback-labels`, not here |
| A test of a page | `tests/e2e/` |

A component does not decode a transaction and has no text of its own. There is no `public/` folder and no API route.

## Planned

A scaffold file shows where planned work goes. It has draft types and open questions, but no behavior, and no working file imports it. The tests for it are only `it.todo` lines.

Use these steps to start such a task:

1. Read the open questions in the file. A person must answer them, and must agree to each change of a type that core exports.
2. Write the code and the tests. Replace each `it.todo` line with a real test.
3. Remove the "Scaffold" comment, the row in this table and the "Scaffold" line in `ROADMAP.md`.

| Path | Task | State |
|---|---|---|
| `lib/payer.ts` | WEB-5 | scaffold |
| `lib/interfaces.ts` | WEB-22 | scaffold |
| `lib/facts.ts` | WEB-23 | scaffold |
| `components/NetworkNote.tsx` | WEB-8 | scaffold |
| `components/Conditions.tsx` | WEB-10 | scaffold |
| `components/ClassicOperation.tsx` | WEB-11 | scaffold |
| `tests/unit/label-source.test.ts`: only the lines for the permission list | WEB-7 | scaffold |
| `tests/unit/payer.test.ts`, `interfaces.test.ts`, `facts.test.ts`, `network-note.test.tsx`, `conditions.test.tsx`, `classic-operation.test.tsx` | The task of the file with the same name | scaffold |
| `tests/e2e/README.md` | WEB-2, WEB-6, WEB-8, WEB-9, WEB-10, WEB-11, WEB-15, WEB-21 | scaffold |

### Tasks with no new file

These tasks change files that exist, so there is no scaffold for them.

| Task | File |
|---|---|
| WEB-2 | `lib/reader.ts`, `components/Checker.tsx`, `components/Result.tsx` |
| WEB-3, WEB-4, WEB-6, WEB-9, WEB-13 | `lib/present.ts`, `components/Call.tsx`, `lib/messages.ts` |
| WEB-7 | `components/Call.tsx`, with `lib/label-source.ts` |
| WEB-12 | `components/Call.tsx` |
| WEB-15 | `playwright.config.ts`, `.github/workflows/ci.yml` |
| WEB-16 | `.github/workflows/ci.yml`, `tests/integration/labels.test.ts` |
| WEB-20 | `lib/input.ts` |
| WEB-21 | `components/Checker.tsx`, `lib/reader.ts`. It needs the cancel signal of CORE-18 |

The other tasks in [ROADMAP.md](../ROADMAP.md) are documents, settings, releases or decisions of a person.
