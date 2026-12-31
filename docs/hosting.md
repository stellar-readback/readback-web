# Put the page online

This guide is for the owner of the project. The page is not online yet.

The page has no server code that reads a transaction. A host only sends the files, with the security headers of `next.config.ts`.

## What the host must do

- Run Next.js, or read the headers of `next.config.ts`. A plain static host does not send them.
- Run `sh scripts/host-install.sh` to install. This script gets `readback-core`, because a host downloads only this repo.
- Use Node 22.18 or later.
- Add no analytics, no error reporting and no other script. See WEB-D1 in [Constraints.md](Constraints.md).

`vercel.json` has these settings for Vercel. We tested the build with the Vercel command line tool on a computer, with no account. No host has run it yet.

## Before you start

These tasks in [ROADMAP.md](../ROADMAP.md) need a decision from you:

- WEB-24: the host. Read its terms. For example, the free plan of Vercel is only for personal or non-commercial use.
- WEB-25: the network servers. The operator of a server sees the contract IDs and the internet address of each reader.
- WEB-26 also depends on reviews by people (WEB-14, WEB-17, WEB-18 and LABELS-9). If you publish before them, the page must continue to say that the labels and translations are not reviewed.

## Steps for Vercel

1. Sign in to Vercel with the GitHub account that manages the organization.
2. Select "Add New", then "Project", and import `readback-web`. Give Vercel access to this repo only.
3. Change no build setting, and add no environment variable. `vercel.json` has the settings.
4. Do not turn on "Web Analytics" or "Speed Insights".
5. Select "Deploy".

After that, each change on `main` starts a new deployment. It uses the newest `main` of `readback-core`. A change in `readback-core` only does not start one: select "Redeploy".

## Checks after each first deployment on a host

Replace the address with yours:

```sh
curl -sI https://example.org/ | grep -iE "content-security-policy|referrer-policy|x-content-type-options"
```

- The three headers are there on `/`, `/editor` and `/learn`.
- The address starts with `https://`.
- The three examples work.
- One pasted transaction works, and its text is in no request (see the "Network" tab of the browser).
