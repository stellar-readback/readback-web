# readback-web

[![CI](https://github.com/stellar-readback/readback-web/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/stellar-readback/readback-web/actions/workflows/ci.yml)
[![License: Apache-2.0](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Open the page](https://img.shields.io/badge/open-the_page-17529c.svg)](https://stellar-readback.vercel.app)

Your wallet asks you to sign something, and you do not understand it. Copy it, paste it on this page, and read what it does:

> Swap 100 XLM for at least 24 USDC

![The Readback page explains a contract call: "Swap 100 XLM for at least 24 USDC", then the values, what Readback does not know, and that no person has reviewed the labels](docs/images/swap.png)

Open the page: <https://stellar-readback.vercel.app>. It is a draft: no person has reviewed the labels or the translations.

If the page cannot explain a step, it says so clearly. Then you know that you must stop and ask.

## What is different here

Readback says what a **contract call** means, with words that belong to one exact version of the contract:

- **Exact version.** Each label file belongs to the hash of the contract code. If the contract gets new code, the labels stop, and you see the raw call.
- **Evidence.** Each label file has a review file: where the source code is, and what proves that the contract on the network came from it. If there is no proof, the file says so.
- **No guess.** If one check fails, there is no explanation, only the raw call and the reason.

**Readback and SoroSentinel Guard.** The maintainer of Readback also works on [SoroSentinel Guard](https://github.com/SoroSentinel/Sorosentinel-guard). The two answer different questions:

| | Question | How |
|---|---|---|
| Readback | What does this call mean? | Labels for each contract version, in English, Spanish and French |
| Guard | What can this transaction do to my accounts? | Simulation, balance changes, and a list of findings |

Readback does not simulate, and it does not look for risks. Guard has no labels for each contract. You can use the two together.

## The pages

- **Check**: paste a transaction, or the hash of a recent transaction. You can also copy the full explanation (including all cautions and full addresses) as plain text.
- **Label editor**: choose a contract, name its values in a form, see the result, and download the label file.
- **Learn**: what a transaction is, what signing means, and what this page cannot do. For people who are new to this.

The page, the 404 page, and the no-JavaScript notice are in English, Spanish and French. No person has checked the translations yet. The bundled label data currently covers 28 mainnet contracts (all drafts).

## What happens with your data

- Your browser reads the transaction and builds any plain-text copy locally. The text that you paste does not leave the page.
- The page asks a Stellar network server about the contracts. That server sees the contract IDs and your internet address. If you paste a transaction hash, the page asks you first, because a private key can look the same. If you agree, the server also sees the hash.
- If the text looks like a secret key or recovery words, the page clears the field and sends nothing. This is a help, not a guarantee. Never paste a secret.
- The page stores only your choice of language and network.

A clear sentence is not a recommendation. Labels are statements by their authors, and all of them are drafts now.

## Start it on your computer

This repo uses `readback-core` through `file:../readback-core`. Put the two repos in one parent folder. CI does the same: it checks out `readback-core` and `readback-labels` from the same GitHub owner into sibling folders beside this one. The label data is a copy in `data/labels.json` and `data/interfaces.json`, so `readback-labels` is necessary locally only to update it or run the bundle check.

```sh
# in the parent folder of the repos
cd readback-core && npm ci && npm run build && cd ..
cd readback-web && npm ci && npm run build
npm run start
```

Then open http://localhost:3000. The three examples work with no network.

## Status

This is version 0.1.0. It follows a **draft** standard, the Stellar proposal "Contract Display Descriptors", at commit `19e64bc5f3f48b5ee204181e1745c24640f58653`. The draft can change. Nobody outside the project has audited this code.

## For developers

You need Node 22.18 or later.

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site and follows your changes |
| `npm run build` | Makes the production site |
| `npm run typecheck` | Checks the types (build one time first) |
| `npm run lint` | Checks the code style |
| `npm test` | Runs the unit and integration tests |
| `npm run test:e2e` | Runs the browser tests. First run `npx playwright install chromium firefox webkit` |
| `npm run labels` | Splits `../readback-labels/dist/bundle.json` into `data/labels.json` and `data/interfaces.json`. CI builds `readback-labels` and checks that both files match the bundle |
| `npm run examples` | Makes the three examples again, with data from mainnet |

The network servers are in `lib/networks.ts`. The site has a security policy that lets the browser connect to those servers only.

More documents: [roadmap](ROADMAP.md), [how to put the page online](docs/hosting.md), [project structure](docs/project_structure.md), [constraints for AI agents](docs/Constraints.md), [architecture](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md), [data flow](https://github.com/stellar-readback/readback-core/blob/main/docs/FLOW.md) and [decisions](https://github.com/stellar-readback/readback-core/blob/main/docs/Decision.md).

## Help

You can help with code, labels or words. [CONTRIBUTING.md](CONTRIBUTING.md) has the setup in one block, and the [open issues](https://github.com/stellar-readback/readback-web/issues) say what is necessary.

| Maintainer | Questions | Security problems |
|---|---|---|
| [@Teescom](https://github.com/Teescom) | [Open an issue](https://github.com/stellar-readback/readback-web/issues/new/choose) | [Report in private](https://github.com/stellar-readback/readback-web/security/advisories/new) |

## The four repos

| Repo | What it is |
|---|---|
| [`readback-core`](https://github.com/stellar-readback/readback-core) | The library that reads a call and explains it |
| [`readback-cli`](https://github.com/stellar-readback/readback-cli) | The command line tool to write, check and use label files |
| [`readback-labels`](https://github.com/stellar-readback/readback-labels) | The label files, with the evidence for each one |
| [`readback-web`](https://github.com/stellar-readback/readback-web) | The web page for everybody |

## License

Apache-2.0. See [LICENSE](LICENSE). The B612 typeface has the SIL Open Font License 1.1.
