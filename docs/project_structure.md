# Project structure: readback-web

This repo is one Next.js app. It is not an npm package (`private: true`). For the task of each source file, see [ARCHITECTURE.md](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#2-components).

## Tree

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/        Forms for a problem and an idea
│   ├── pull_request_template.md
│   └── workflows/
│       ├── ci.yml             Builds core, then build, types, lint, all tests and browser tests
│       └── malware.yml        Starts the malware check of readback-core for a pull request and each week
├── .editorconfig              Text format: UTF-8, LF, two spaces
├── .gitignore                 Files that git ignores
├── AGENTS.md                  Instructions for coding agents
├── CHANGELOG.md               Changes that users can see
├── CLAUDE.md                  Imports AGENTS.md
├── CODE_OF_CONDUCT.md         Rules for the community
├── CONTRIBUTING.md            How to help
├── LICENSE                    Apache-2.0
├── README.md                  What the page does, and what happens with your data
├── ROADMAP.md                 Remaining tasks. A maintainer updates it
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
│   ├── NotesAhead.tsx         Tells a person who listens that cautions come after the values
│   ├── NetworkNote.tsx        Shows the network that a result used
│   ├── ClassicOperation.tsx   One explained classic operation with cautions
│   └── Conditions.tsx         Fee, memo, time/ledger/sequence limits and extra signers
├── data/
│   ├── labels.json            Copy of descriptors, reviews, phrases and tokens from readback-labels
│   ├── interfaces.json        Contract interfaces from readback-labels, loaded lazily by /editor
│   └── examples.json          Three examples, with recorded contract data and interfaces
├── docs/
│   ├── Constraints.md         What an agent must not touch in this repo
│   ├── hosting.md             How to put the page online
│   ├── project_structure.md   This file
│   ├── images/                Pictures for the README files
│   └── screen-reader-test.md  Steps and report form for a test with a screen reader
├── eslint.config.js           Lint rules
├── lib/                       Logic with no page elements
│   ├── input.ts               Kind of the pasted text, secrets
│   ├── reader.ts              Joins core, the RPC server and the labels
│   ├── present.ts             Cautions, short addresses, translated values
│   ├── draft.ts               Logic and sample values of the editor
│   ├── label-source.ts        What a review permits the page to say about a contract
│   ├── labels.ts              Access to data/labels.json
│   ├── examples.ts            Access to data/examples.json
│   ├── example-time.ts        End time of the made-up calls in the examples and the editor
│   ├── messages.ts            All text of the page in three languages
│   ├── networks.ts            RPC servers. The security policy uses them
│   ├── settings.ts            Language and network, in browser storage
│   ├── payer.ts               Compares the approving account (`authAddress`) with the operation source
│   ├── active.ts              True when the code of the page is active

│   ├── facts.ts               Facts about extreme values and end ledgers, beside the value
│   └── interfaces.ts          Lazy loader for data/interfaces.json, used only by /editor
├── next.config.ts             Security policy and headers
├── package.json
├── package-lock.json
├── playwright.config.ts       Browser tests: desktop, 320 px, dark
├── scripts/
│   ├── host-install.sh        Installs the site on a host that downloads only this repo
│   ├── labels.ts              Splits the bundle into data/labels.json and data/interfaces.json
│   └── examples.ts            Makes data/examples.json from mainnet
├── tests/
│   ├── e2e/                   Browser tests
│   ├── helpers/page.ts        A page with a fake network
│   ├── integration/           Labels, examples and messages with core
│   └── unit/                  Input, cautions, rules for the source files
├── vercel.json                Build settings for Vercel
├── tsconfig.json              Types. "@/" is the root of the repo
└── vitest.config.ts           Two test projects: unit and integration
```

## Files that a command makes

Do not edit these by hand.

| Path | Made by | In git |
|---|---|---|
| `data/labels.json`, `data/interfaces.json` | `npm run bundle` in `readback-labels`, then `npm run labels` here | Yes |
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
| *(none)* | — | — |

### Tasks with no new file

These tasks change files that exist, so there is no scaffold for them.

| Task | File |
|---|---|
| WEB-15 | `playwright.config.ts`, `.github/workflows/ci.yml` |
| WEB-16 | `.github/workflows/ci.yml`, `tests/integration/labels.test.ts` |
| WEB-21 | `components/Checker.tsx`, `lib/reader.ts`. It needs the cancel signal of CORE-18 |

The other tasks in [ROADMAP.md](../ROADMAP.md) are documents, settings, releases or decisions of a person.
