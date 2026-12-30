# Planned browser tests

Scaffold for WEB-2, WEB-6, WEB-8, WEB-9, WEB-10, WEB-11, WEB-15 and WEB-21. Task: [ROADMAP.md](../../ROADMAP.md#m1-correct-and-honest-results).

The spec files in this folder are real tests. This file lists only the cases that do not exist yet. Remove a row when its test exists. Playwright has no `todo`, and a skipped test looks like a test.

| Task | Case | File |
|---|---|---|
| WEB-2 | With no server, the page shows each argument and the network error | `check.spec.ts` |
| WEB-6 | An unverified token, a known Stellar asset and an unknown one | `check.spec.ts` |
| WEB-8 | After a change of the network, the old result is not on the page | `check.spec.ts` |
| WEB-9 | `trust` shows the code and the issuer with the raw call closed | `check.spec.ts` |
| WEB-10 | A memo, a fee-bump transaction and no time limit, at 320 px too | `conditions.spec.ts`, new |
| WEB-11 | A sentence for each classic operation | `operations.spec.ts`, new |
| WEB-15 | The current tests in Firefox and WebKit | `playwright.config.ts`: two new projects, no new spec file |
| WEB-21 | Cancel a slow reading: no request starts after that, and the text stays | `cancel.spec.ts`, new |
