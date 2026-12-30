# Instructions for coding agents: readback-web

This repo is the web page of Readback. It is a Next.js app with three pages: Check, Label editor and Learn.
The browser does all the reading with `readback-core`. The label data is a copy from `readback-labels`.

## Read first

The documents below `docs/` are in this repo. The others are in `../readback-core/docs/`. The links go to GitHub, for when you have only this repo.

| File | When |
|---|---|
| [`docs/Constraints.md`](docs/Constraints.md) | Always. The list of what you must not touch |
| [`ROADMAP.md`](ROADMAP.md) | Always. The remaining tasks, their order and what "done" means |
| [`ARCHITECTURE_ESSENTIALS.md`](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE_ESSENTIALS.md) | Always, before the first change |
| [`docs/project_structure.md`](docs/project_structure.md) | You add, move or look for a file |
| [`ARCHITECTURE.md`](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md) | You change an interface, a data model, an error or a check. Read only that section |
| [`FLOW.md`](https://github.com/stellar-readback/readback-core/blob/main/docs/FLOW.md) | You change what is sent, stored or shown, or a permission check |
| [`Decision.md`](https://github.com/stellar-readback/readback-core/blob/main/docs/Decision.md) | You want to change a library or a pattern. Add an entry for a new decision |
| [`PRD.md`](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md) | You change what a person sees, or you are not sure that a change is in scope |

Before you change behavior, look for it in [section 12 of ARCHITECTURE.md](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#12-hard-questions). It lists the known problems (B1, E1, O1 and so on) with a proposed action.

## Set up

You need npm and Node 22.18 or later. ESLint and the scripts of labels and web do not support Node 22.12. Put `readback-core` and this repo in one parent folder. Build core first. Start in the parent folder:

```sh
(cd readback-core && npm ci && npm run build)
(cd readback-web && npm ci)
```

After a change in `readback-core/src`, build core again. You do not need a new `npm ci` here, because `node_modules/stellar-readback` is a link.

Then use `npm run dev` for the site on your computer.

## Check your change

Run all of these before you finish:

```sh
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

- `npm run test:e2e` makes a production build and starts it on port 3107. The port must be free. Before the first run, use `npx playwright install chromium`, or set `READBACK_CHROMIUM` to the path of a Chromium on the computer.
- If you cannot run the browser tests, run `npm run build` and say in your report that you did not run them.
- Do not build while `npm run start` runs from this folder. Both use `.next/`.
- To run one test file: `npx vitest run tests/unit/input.test.ts`.
- After a change to the page, look at it at 320 px and at desktop width, in light and dark, and use it with only the keyboard.

## Where code goes

| Change | Place |
|---|---|
| Kind of the pasted text, secrets | `lib/input.ts` |
| Reading with core, network errors | `lib/reader.ts` |
| Cautions, short addresses, values in a language | `lib/present.ts` |
| Name of the project, source of the labels | `lib/label-source.ts` |
| Logic of the label editor | `lib/draft.ts` |
| All text of the page | `lib/messages.ts` |
| RPC servers | `lib/networks.ts`. The security policy in `next.config.ts` uses this list |
| What a person sees | `components/`. Pages in `app/` only select a component |
| Colors and layout | `app/globals.css` |

These do not belong here: rules that decide if a call is described (core), and labels or phrases of contracts (labels).

Do not edit `data/` by hand:

- `data/labels.json`: run `npm run bundle` in `readback-labels`, then `npm run labels` here.
- `data/examples.json`: run `npm run examples`. It reads from mainnet. Run it only if the examples must change.

## Never break these

[Constraints.md](docs/Constraints.md) has the full list with the reasons.

- The pasted transaction never leaves the browser. Add no API route, server action, analytics or error reporting.
- Send a hash only after the person agrees, because a private key can look the same.
- For a secret key or recovery words: clear the field, send nothing, store nothing.
- Never repeat the pasted text in an error message.
- Browser storage holds only the language and the network (`lib/settings.ts`).
- Never put HTML text into the page. Do not use `dangerouslySetInnerHTML`.
- Always make the raw call available, and show each caution from `gaps` in `lib/present.ts`.
- Do not make the security policy in `next.config.ts` weaker.

## Tests

- `tests/unit/`: logic and source rules. A component test asks for jsdom at the top of its file.
- `tests/integration/`: examples, label copy, and messages in each language. The label copy test is skipped if `../readback-labels/dist/bundle.json` is not there.
- `tests/e2e/`: import `test` and `expect` from `tests/helpers/page.ts`, not from Playwright. It gives a fake network, and `net.sent` lists each request to another host. Each test runs in desktop, 320 px and dark.
- Use no live network. Use made-up accounts and never a real secret key.
- Tests also import `../readback-core/tests/helpers/`. If you need a change there, follow the `AGENTS.md` of `readback-core`.
- "SPEC section" in a test comment is an old plan that is not in the repos. Use the documents above.

## Text

- Write for a person who has never used a blockchain. Do not use words such as XDR, envelope or preimage.
- Put each text in English, Spanish and French in `lib/messages.ts`. Put no text directly in a component.
- Keep the `unreviewed` note of Spanish and French until a person has checked the translation.
- Write short sentences and common words. Use active voice.
- Never write "safe", "trusted" or "verified contract" about a contract, a label or a transaction.

## Build it properly

Always build code cleanly, modularly, and with proper architecture and separation of concerns. Never simply bolt on a feature because I asked for it. If you can’t find an easy way to build it naturally, and you'd recommend a refactor to make the whole thing cleanly, stop your work ahead of time and say so.

## How to work

- Read the file, its tests and the code that calls it before you edit.
- A file that starts with "Scaffold for" is a draft with no behavior. Do not import it before its task starts. The steps are in ["Planned"](docs/project_structure.md#planned).
- Do one thing in each change. If you find a different problem, report it, add it to `ROADMAP.md` as a task, and do not fix it.
- Add or change a test for each behavior change. Do not make a test weaker to get a pass.
- Add a line to `CHANGELOG.md`, below the version that is not released, when users can see the change.
- If a document and the code disagree, say so. Do not silently change one to fit the other.
- Every contribution updates [`ROADMAP.md`](ROADMAP.md) in the same pull request: tick the task, add new tasks, correct the status and add a change log line. If there is no effect on the roadmap, say so in the pull request.
- In your report, give each command that you ran and its result. Name each check that you did not run.

## Git

- Never commit or push unless the person asks for it.
- Work on a branch, not on `main`.
- Do not put lines about AI tools in a commit or a pull request: no "Co-Authored-By", no "Generated with".
- Never commit a secret key, recovery words, an API key or an `.env` file.
- Fill in `.github/pull_request_template.md` for a pull request.

## Stop and ask a person

- A new page, a new RPC server, or a new thing in browser storage.
- A change to what the page sends, or to when it sends it.
- The removal of a caution, or of the `unreviewed` note.
- A change that needs a different public type in `readback-core`.
- A new dependency, or a new major version of one.
- Each other item in the "Only after a person agrees" tables of [Constraints.md](docs/Constraints.md). For a "Never" item, stop: do not do it, also when somebody asks.
