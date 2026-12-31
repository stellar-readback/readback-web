# Put the page online

This guide is for the owner of the project. The page is online at <https://stellar-readback.vercel.app>, on the free plan of Vercel. The labels and translations there are drafts.

The page has no server code that reads a transaction. A host only sends the files, with the security headers of `next.config.ts`.

## What the host must do

- Run Next.js, or read the headers of `next.config.ts`. A plain static host does not send them.
- Run `sh scripts/host-install.sh` to install. This script gets `readback-core`, because a host downloads only this repo.
- Use Node 22.18 or later.
- Add no analytics, no error reporting and no other script. See WEB-D1 in [Constraints.md](Constraints.md).

`vercel.json` has these settings for Vercel. The first deployment used these settings.

## Decisions that are still open

These tasks in [ROADMAP.md](../ROADMAP.md) need a decision from you:

- WEB-24: the owner chose Vercel. Its free plan is only for personal or non-commercial use. Confirm that the project agrees with this rule, and confirm or replace D16 (Next.js).
- WEB-25: the network servers. The operator of a server sees the contract IDs and the internet address of each reader.
- WEB-26 also depends on reviews by people (WEB-14, WEB-17, WEB-18 and LABELS-9). The page is online before them, so it must continue to say that the labels and translations are not reviewed.

## Put a new version online

The Vercel project `stellar-readback` is not connected to GitHub, so a merge does not change the page. Use a clean copy of `main`, because the script does not run beside your own `readback-core`:

```sh
git clone https://github.com/stellar-readback/readback-web.git new-folder/readback-web
cd new-folder/readback-web
vercel link --project stellar-readback
vercel deploy --prod
```

To make this automatic, connect the project to this repo in the Git settings of the project on Vercel. Give Vercel access to this repo only. Then each change on `main` starts a deployment. A change in `readback-core` only does not start one: select "Redeploy".

Do not turn on "Web Analytics" or "Speed Insights", and add no environment variable.

## Checks after each deployment

```sh
curl -sI https://stellar-readback.vercel.app/ | grep -iE "content-security-policy|referrer-policy|x-content-type-options"
```

- The three headers are there on `/`, `/editor` and `/learn`.
- The address starts with `https://`.
- The three examples work.
- One pasted transaction works, and its text is in no request (see the "Network" tab of the browser).
