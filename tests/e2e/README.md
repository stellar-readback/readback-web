# Browser tests

The spec files in this folder cover the Check page, accessibility (`access.spec.ts`), transaction conditions (`conditions.spec.ts`), explained classic operations (`operations.spec.ts`), the label editor (`editor.spec.ts`), and cancelling a slow reading (`cancel.spec.ts`).

`playwright.config.ts` runs all spec files on Chromium (`desktop`), Firefox (`firefox`), and WebKit (`webkit`), and runs `access.spec.ts` on narrow (320 px) and dark-mode Chromium projects.
