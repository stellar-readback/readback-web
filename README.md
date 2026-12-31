# readback-web

Your wallet asks you to sign something, and you do not understand it. Copy it, paste it on this page, and read what it does:

> Send 25 USDC to GDEZZ…6V2X6

Open the page: <https://stellar-readback.vercel.app>. It is a draft: no person has reviewed the labels or the translations.

If the page cannot explain a step, it says so clearly. Then you know that you must stop and ask.

## The pages

- **Check**: paste a transaction, or the hash of a recent transaction.
- **Label editor**: choose a contract, name its values in a form, see the result, and download the label file.
- **Learn**: what a transaction is, what signing means, and what this page cannot do. For people who are new to this.

The page is in English, Spanish and French. No person has checked the translations yet.

## What happens with your data

- Your browser reads the transaction. The text that you paste does not leave the page.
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

## The four repos

| Repo | What it is |
|---|---|
| `readback-core` | The library that reads a call and explains it |
| `readback-cli` | The command line tool to write, check and use label files |
| `readback-labels` | The label files, with the evidence for each one |
| `readback-web` | The web page for everybody |

## License

Apache-2.0. See [LICENSE](LICENSE). The B612 typeface has the SIL Open Font License 1.1.
