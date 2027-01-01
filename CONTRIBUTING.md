# How to help

Thank you for your interest. Small changes are welcome, and corrections of words are as useful as code.

1. Choose an open issue, and write a comment that you want to do it. A maintainer gives it to you. For a small correction, no issue is necessary. For a large change with no issue, open one before you start.
2. Fork this repo, and make your change on a branch.
3. Run the checks below.
4. Open a pull request. Say what you changed and how you checked it.

A [malware check](https://github.com/stellar-readback/readback-core/blob/main/security/README.md) reads each pull request. If it says that a maintainer must look at a place, you do not need to do anything.

You do not need to change `ROADMAP.md`. A maintainer updates it after the merge, so pull requests do not conflict there. If you find a different problem, open an issue for it.

If something is not clear, ask in the issue.

For the place of each file, see [project structure](docs/project_structure.md). If you use an AI agent, it must follow [AGENTS.md](AGENTS.md) and [Constraints.md](docs/Constraints.md).

## Set up

You need Node 22.18 or later. This repo uses `readback-core`, and the two folders must be in the same parent folder. If `readback-core` is not there, you see `Cannot find module 'stellar-readback'`.

```sh
git clone https://github.com/stellar-readback/readback-core
git clone https://github.com/<your name>/readback-web
cd readback-core && npm ci && npm run build && cd ..
cd readback-web && npm ci
```

## Checks

```sh
npm run build
npm run typecheck
npm run lint
npm test
```

The label data is a copy in `data/`, so `readback-labels` is necessary only to update it. The browser tests (`npm run test:e2e`) are optional on your computer. CI runs them.

## Rules for this repo

- Write for a person who has never used a blockchain. Put each text in all three languages in `lib/messages.ts`.
- Never send the pasted text to a server. Never put HTML text into the page.
- Look at your change at 320 px and at desktop width, in light and dark, and use it with only the keyboard.

Add a test when you change behavior. Add a line to `CHANGELOG.md` when users can see the change. Your contribution has the Apache-2.0 license.
