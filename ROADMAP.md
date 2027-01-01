# Roadmap: readback-web

This file has the remaining tasks of `readback-web`. The [roadmap of readback-core](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md) has the plan for the full product: the definition of "100% ready", the order between the repos and the map from each known problem to its task.

## How to update this file

A maintainer updates this file after a merge. A contribution does not change it, so pull requests do not conflict here. For each merge:

1. Tick the task when each point in "Done when" is true. If only a part is complete, do not tick it. Write below the task what remains.
2. Add a task for each new problem that you found. Use the next free number. Never use a number again, also after you remove a task.
3. Correct the count in "Status", and each "Depends on" that changed.
4. Add a line to the change log at the end.

If a task belongs to a different repo, add it to the roadmap of that repo.

"Agent" means that a coding agent can do the task. "Agent, after a person agrees" means that a person must first accept the solution, because it changes a public type, a rule, a warning or a similar thing. "Person" means that an agent must not do it.

## Status

Tasks of this repo: 21 done / 29 total. M0 is not in the count.

## M0: Done

- [x] The page reads a transaction, a permission or a transaction hash. It has three examples that need no network.
- [x] The label editor and the Learn page work.
- [x] The page has English, Spanish and French texts. No person has reviewed the translations.
- [x] The browser tests use Chromium only. The page has no public address. (It has one now: see the change log.)

## M1: Correct and honest results

A result must not hide a value, and an error must not look like a fact. This comes before new functions.

- [x] **WEB-1: Name a project only for the contracts in its review**
  - What: Show the name of the label file only if the contract ID is in the `contracts` list of its review. If not, say that the labels are for the same code in another contract.
  - Why: A label file is for the code. More than one contract can have the same code, with a different owner and different settings. See [E5](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss).
  - Owner: agent, after a person agrees. Size: small. Depends on: nothing.
  - Done when: Tests cover a contract in the list and one that is not in the list, in the main call. The text is in three languages.

- [x] **WEB-2: Show the raw call after a network error**
  - What: Show the raw call from the text, and the network error beside it.
  - Why: One failed request removes the full result. The raw values need no network. See [B1](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#121-what-would-break), [R5](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements), [S3](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#5-safety-requirements).
  - Owner: agent. Size: medium. Depends on: nothing.
  - Done when: A browser test with no server shows each argument of the call and the network error. The page does not say that the call is explained.

- [x] **WEB-3: Show that a token or label request failed**
  - What: Show the new mark or reason of core, in three languages.
  - Why: Now the page shows a raw number and does not say that a request failed. See [B2](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#121-what-would-break), [S10](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#5-safety-requirements).
  - Owner: agent. Size: small. Depends on: [CORE-6](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m1-correct-and-honest-results), [LABELS-1](https://github.com/stellar-readback/readback-labels/blob/main/ROADMAP.md#m1-correct-and-honest-results).
  - Done when: A test with a failed token request shows that the scale could not be read.

- [x] **WEB-4: Show the correct counts**
  - What: Show a caution for hidden members. Do not count list positions that are not in the call. Say "a label for each value" only when all counts are 0.
  - Why: The page can say that each value has a label when a receiver has none. It can also say "14 values have no label" when none is missing. See [E2](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss), [E6](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss), [S3](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#5-safety-requirements).
  - Owner: agent, after a person agrees. Size: small. Depends on: [CORE-4](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m1-correct-and-honest-results), [CORE-5](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m1-correct-and-honest-results).
  - Done when: Tests cover a hidden struct member and a list that is shorter than the labels.

- [x] **WEB-5: Add a caution when a different account pays**
  - What: Compare the address that approves with the source of the operation. For a rule with no `auth`, do not say who pays. Decide also how to show a receiver that is not the source: this is normal in a transfer, but not when a person takes out their own money.
  - Why: The sentence is the same when the money comes from a different account. See [E3](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss).
  - Owner: agent, after a person agrees. Size: small. Depends on: [CORE-8](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m1-correct-and-honest-results).
  - Done when: Tests cover the same account, a different account and a rule with no `auth`, in three languages.

- [x] **WEB-6: Show the mark of an unverified token in the sentence**
  - What: Show the mark and the short contract ID in the sentence. For a Stellar asset that is not in the list of known tokens, show the short issuer in the sentence.
  - Why: A token can use a known name. The page knows only 6 names, so the caution for a different issuer covers few cases. See [E4](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss), [E13](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss), [R9](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements), [S1](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#5-safety-requirements).
  - Owner: agent. Size: small. Depends on: [CORE-7](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m1-correct-and-honest-results), [LABELS-1](https://github.com/stellar-readback/readback-labels/blob/main/ROADMAP.md#m1-correct-and-honest-results).
  - Done when: Browser tests cover an unverified token, a Stellar asset in the list and one that is not in the list.

- [x] **WEB-7: Show the status and the source of the labels in the permission list**
  - What: Show "draft" for each described call in the permission list. Use the same rule for the name of the project as for the main call, and show the same caution for another contract with the same code.
  - Why: The page shows it for the main call only. See [E11](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss), [R28](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements).
  - Owner: agent. Size: small. Depends on: WEB-1.
  - Done when: Tests cover a permission below a call and a permission that is signed alone.

- [x] **WEB-29: Do not name a project for another contract in the label editor**
  - What: When a person loads a contract that is not in the review, do not select the name of the project in the list. Use `labelSource`.
  - Why: The list "Contract with a label file" selects the project for each contract with the same code. See [E5](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss).
  - Owner: agent. Size: small. Depends on: WEB-1.
  - Done when: A test loads an unlisted contract with labelled code, and the name of the project is not selected.

- [x] **WEB-8: Show the network in each result**
  - What: Show the name of the network in the result. Remove the result when the person changes the network.
  - Why: The old result stays on the page after a change of the network. See [E8](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss).
  - Owner: agent. Size: small. Depends on: nothing.
  - Done when: A browser test changes the network, and the old result is not on the page.

- [x] **WEB-9: Name the asset in "Add trustline"**
  - What: Show the asset in the sentence and in the fields.
  - Why: The asset is only in the closed raw call now. See [E7](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss).
  - Owner: agent. Size: small. Depends on: [CORE-9](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m1-correct-and-honest-results), [LABELS-1](https://github.com/stellar-readback/readback-labels/blob/main/ROADMAP.md#m1-correct-and-honest-results).
  - Done when: A browser test of `trust` shows the code and the issuer with the raw call closed.

## M2: Complete reading

A person must see all parts of the transaction before they sign.

- [x] **WEB-10: Show the fee, the memo and the time limits**
  - What: Show them near the sentence, in three languages. Say it clearly when a transaction has no memo.
  - Why: A wrong memo or a large fee can cost money, and the page does not show them. See [E1](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss).
  - Owner: agent. Size: medium. Depends on: [CORE-14](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m2-complete-reading).
  - Done when: Browser tests cover a memo, a fee-bump transaction and a transaction with no time limit, at 320 px too.

- [x] **WEB-11: Show the explanation of classic operations**
  - What: Show the new explanation of core for payments, new accounts, trustlines, settings and merges. Keep the caution for operations that can give away an account.
  - Why: The page shows only a name and the raw contents. See [R14](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements), [R15](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements).
  - Owner: agent. Size: medium. Depends on: [CORE-15](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m2-complete-reading), [CORE-16](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m2-complete-reading).
  - Done when: A browser test for each operation shows a sentence with the accounts, the asset and the amount.

- [x] **WEB-12: Show the delegate accounts of a permission**
  - What: Show each delegate below the main account.
  - Why: They are not in the result now. See [E12](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss), [R7](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements).
  - Owner: agent. Size: small. Depends on: [CORE-17](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m2-complete-reading).
  - Done when: A test with two delegates shows both addresses.

- [x] **WEB-13: Show the first field beside a title with no sentence**
  - What: Use the solution from the task in `readback-labels`.
  - Why: Different actions have the same title. See [E10](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss), [R16](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements).
  - Owner: agent. Size: small. Depends on: [LABELS-2](https://github.com/stellar-readback/readback-labels/blob/main/ROADMAP.md#m2-complete-reading).
  - Done when: A test shows different text for a borrow call and a supply call of a lending pool.

## M3: Reviews, quality and browsers

People check the labels and the words, and the tests cover more cases.

- [ ] **WEB-14: Decide: hide or mark draft labels?**
  - What: Answer question 2 in section 9 of the PRD: is a "draft" note sufficient, or must these labels be off until a review?
  - Why: All 14 files are drafts now. A person with no technical knowledge can possibly not know what "draft" means. See [question 2](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#9-open-product-questions), [R28](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements).
  - Owner: person. Size: small. Depends on: nothing.
  - Done when: The answer is in `docs/Decision.md` of core. If the answer is "hide", there is a new task for it before the public page.

- [x] **WEB-15: Run the browser tests in Firefox and WebKit**
  - What: Add the two browsers. Run only the access tests in all modes, and use the time for the new browsers.
  - Why: All tests use Chromium. Dark mode cannot change the logic, but each test runs in it. See [R33](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements), [R32](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements), [O7](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#123-what-is-overengineered), [web issue 1](https://github.com/stellar-readback/readback-web/issues/1).
  - Owner: agent, after a person agrees. Size: medium. Depends on: nothing.
  - Done when: All points in "Done when" of the GitHub issue are complete.

- [x] **WEB-16: Compare the label data with `readback-labels` in CI**
  - What: Get `readback-labels` in CI, make the bundle, and let the test run. Decide between the newest version and a fixed commit.
  - Why: The test is skipped in CI, so an old copy can become public. See [B11](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#121-what-would-break), [R35](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements), [web issue 2](https://github.com/stellar-readback/readback-web/issues/2).
  - Owner: agent, after a person agrees. Size: small. Depends on: [CORE-1](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m1-correct-and-honest-results).
  - Done when: All points in "Done when" of the GitHub issue are complete.

- [ ] **WEB-17: Test the page with a screen reader**
  - What: Do the tasks in the GitHub issue with NVDA, VoiceOver or TalkBack.
  - Why: Automatic tests do not show if a long result is clear by ear. See [R34](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements), [web issue 3](https://github.com/stellar-readback/readback-web/issues/3).
  - Owner: person. Size: medium. Depends on: WEB-10, WEB-11.
  - Done when: All points in "Done when" of the GitHub issue are complete.

- [ ] **WEB-18: Review the Spanish and French texts of the page**
  - What: Compare `lib/messages.ts` with the English texts. This is separate from the phrase packs.
  - Why: No person has checked these texts. They contain the warnings. See [R17](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements).
  - Owner: person. Size: medium. Depends on: WEB-10, WEB-11, WEB-23.
  - Done when: A person who knows the language approved each one, and the `unreviewed` note of that language is removed.

- [ ] **WEB-19: Test the page with people who do not know blockchains**
  - What: Ask people to read some results and to say in their own words what they would sign.
  - Why: We do not know if people understand the sentences (section 7 of the PRD).
  - Owner: person. Size: medium. Depends on: WEB-10, WEB-11.
  - Done when: A public report with no personal data says what people did not understand. Each problem has a task.

- [x] **WEB-20: Refuse a text that is too long**
  - What: Set a maximum length before the secret check. Do not send or store the text.
  - Why: One million letters stopped the page for some seconds. See [B15](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#121-what-would-break).
  - Owner: agent. Size: small. Depends on: nothing.
  - Done when: A test with one million letters gives a clear message in less than one second. The largest test transaction still works.

- [x] **WEB-21: Add a button to cancel a reading**
  - What: Stop the open requests and go back to the text.
  - Why: A request can wait 15 seconds, and the person can only leave the page. See [B8](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#121-what-would-break).
  - Owner: agent. Size: small. Depends on: [CORE-18](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m3-reviews-quality-and-browsers).
  - Done when: A browser test cancels a slow reading. No request starts after that, and the text is still in the field.

- [x] **WEB-22: Load the contract interfaces only when they are necessary**
  - What: Put the interfaces in a separate file for the label editor, and the one that an example needs with the example data.
  - Why: They are 155 KB of the 224 KB of label data. The Check page needs them for only one example. See [O5](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#123-what-is-overengineered).
  - Owner: agent. Size: small. Depends on: WEB-16.
  - Done when: The Check page does not load the interfaces, and the three examples still work with no network.

- [x] **WEB-23: Show facts about extreme values**
  - What: Decide which facts need only the value, and which need the meaning of a field. Then show, for example, "in the past" or "no practical limit". Give no advice.
  - Why: A minimum of 0 or a very large allowance has no caution now. See [E9](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#122-edge-cases-we-miss).
  - Owner: agent, after a person agrees. Size: medium. Depends on: nothing.
  - Done when: Tests cover a minimum of 0, the largest allowance, a time in the past and an end ledger, in three languages.

## M4: Release

Core comes first, because the CLI needs it from npm.

- [ ] **WEB-24: Choose the host and confirm Next.js**
  - What: Choose where the page runs. Confirm or replace D16 (Next.js) in `docs/Decision.md` of core. The host must send the security headers of `next.config.ts` (D19).
  - Why: A plain static host does not send these headers. See [R37](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements).
  - Owner: person. Size: small. Depends on: nothing.
  - Done when: D16 has the status "accepted" or "replaced", and a new entry names the host.

- [ ] **WEB-25: Choose the RPC servers for the public page**
  - What: Answer question 7 in section 9 of the PRD. Read the terms and the limits of each server.
  - Why: The operator sees the contract IDs and the internet address of the reader. See [question 7](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#9-open-product-questions).
  - Owner: person. Size: small. Depends on: nothing.
  - Done when: `lib/networks.ts` has the servers that a person chose, and the page names who gets this data.

- [ ] **WEB-26: Publish the page**
  - What: An agent can prepare the configuration. A person makes the account and starts the first deployment.
  - Why: People must now run the page on their own computer. See [R37](https://github.com/stellar-readback/readback-core/blob/main/docs/PRD.md#4-requirements).
  - Owner: person. Size: medium. Depends on: all of M1 in the four repos, all of M2 in the four repos, [CORE-3](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m1-correct-and-honest-results), [CORE-1](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m1-correct-and-honest-results), WEB-24, WEB-25, WEB-14, WEB-15, WEB-16, WEB-17, WEB-18, WEB-20, [LABELS-9](https://github.com/stellar-readback/readback-labels/blob/main/ROADMAP.md#m3-reviews-quality-and-browsers).
  - Done when: The page has a public address with HTTPS. The security headers are correct there. The three examples and one pasted transaction work.

## M5: Later

These tasks are not necessary for "100% ready".

- [ ] **WEB-27: Decide if the label editor gets new functions**
  - What: Do this only after the main page is public. The editor and the CLI do the same work.
  - Why: No person outside the project has used the editor. See [O8](https://github.com/stellar-readback/readback-core/blob/main/docs/ARCHITECTURE.md#123-what-is-overengineered).
  - Owner: person. Size: small. Depends on: WEB-26.
  - Done when: The decision is in `docs/Decision.md` of core.

- [x] **WEB-28: Replace "SPEC section" in the test comments**
  - What: Write the section of the standard, or the requirement in the PRD, in place of "SPEC section" and "SPEC rule".
  - Why: The comments name an old plan that is not in the repos.
  - Owner: agent. Size: small. Depends on: nothing.
  - Done when: A search for "SPEC section" and "SPEC rule" in `tests/` finds nothing, and the tests pass.

- [x] **WEB-30: Show path payments and offers**
  - What: Print the new explanations of core, and accept an operation type that this version does not know.
  - Why: They are 82% of the classic operations in a sample of one day. See [D31](https://github.com/stellar-readback/readback-core/blob/main/docs/Decision.md#d31-an-application-shows-an-operation-type-that-it-does-not-know-as-raw-contents).
  - Owner: agent. Size: medium. Depends on: CORE-36.
  - Done when: Tests cover each type in three languages, and an unknown type shows its raw contents.

## Tasks for a person

An agent must not do these: WEB-14, WEB-17, WEB-18, WEB-19, WEB-24, WEB-25, WEB-26, WEB-27.

## Change log

| Date | Task | What changed |
|---|---|---|
| 2026-12-30 | None | Made this file |
| 2026-12-30 | WEB-1, WEB-2, WEB-5, WEB-6, WEB-7, WEB-8, WEB-9, WEB-10, WEB-11, WEB-15, WEB-21, WEB-22, WEB-23 | Added scaffold files: draft types, notes and `it.todo` tests. No task is complete, and no behavior changed |
| 2026-12-30 | WEB-1 | Done. The page names a project only for a contract in the review, and gives a caution for the same code in another contract. WEB-7 now includes this caution |
| 2026-12-30 | WEB-29 | New task: the label editor selects a project for another contract with the same code |
| 2026-12-30 | WEB-7, WEB-8, WEB-20, WEB-28, WEB-29 | Done. Showed draft status and label source in permission trees (WEB-7), used `labelSource` in the label editor dropdown (WEB-29), added `NetworkNote` and cleared results on network change (WEB-8), refused overly long inputs before secret scanning (WEB-20), and replaced "SPEC section" test comments (WEB-28) |
| 2026-12-30 | WEB-2..6, WEB-9 | Done. Kept raw call visible alongside network error alert on RPC failure (WEB-2), showed token/label source failure messages in 3 languages (WEB-3), counted hidden members and excluded out-of-bounds list fields from omitted counts (WEB-4), added different-payer caution via `lib/payer.ts` (WEB-5), kept unverified token marks and unknown Stellar issuers in sentences (WEB-6), and displayed the asset in both sentence and visible fields for `Add trustline` (WEB-9) |
| 2026-12-30 | WEB-10..13 | Done. Added `components/Conditions.tsx` showing fee, fee-bump payer/inner fee, memo, time/ledger/sequence limits and extra signers in 3 languages (WEB-10), added `components/ClassicOperation.tsx` for explained classic operations with account-control/merge cautions and collapsible raw details (WEB-11), rendered recursive permission delegates in `components/Call.tsx` (WEB-12), and verified synced `LABELS-2` intent sentences distinguish lending pool actions (WEB-13) |
| 2026-12-30 | WEB-23 | Facts beside a value: 0, the largest number, and a time in the past. The end ledger remains. The secret tests also use the shared list of CLI-25 |
| 2026-12-31 | WEB-15, WEB-16, WEB-22 | Done WEB-16 (CI checks out and builds `readback-labels`, documented in `README.md`) and WEB-22 (split `data/interfaces.json`, lazy-loaded via `lib/interfaces.ts` in `Editor.tsx`, embedded swap spec in `data/examples.json`). Updated CI to install `chromium firefox webkit` for WEB-15 (left unticked pending Q/A verification) |
| 2026-12-31 | WEB-15, WEB-21, WEB-23 | Ticked WEB-15 (Chromium + Firefox + WebKit green in GitHub Actions CI on PR #8). Done WEB-21 (Cancel button with `AbortController` in `Checker.tsx` and `signal` threading + batched `contracts` in `lib/reader.ts`) and WEB-23 (end-ledger facts via `fetchLatestLedger`, `ReadLedger`, and `findLedgerFact` beside `Expires (ledger)` fields and permission expirations in en, es, fr). Synced `data/labels.json` & `data/interfaces.json` via `npm run labels` |
| 2026-12-31 | [CORE-33](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md#m5-later) | CI gives a warning when a pull request does not change `ROADMAP.md`. It does not stop the pull request |
| 2026-12-31 | WEB-15 | Corrected: the first page and the label editor lost a pasted text, a click or a selection before the code of the page was active. Two WebKit tests failed at times in CI for this reason. The controls are now disabled until then (`lib/active.ts`), with tests |
| 2026-12-31 | WEB-16 | Updated `data/labels.json`: a permission for `plant` of the KALE farm now has labels |
| 2026-12-31 | WEB-17 | Prepared: the sentence of each step is now a heading and names its step, with a test. The task stays open, because a person must use a real screen reader |
| 2026-12-31 | WEB-17 | Prepared: the page announces cautions before the values, each permission is a heading, and `docs/screen-reader-test.md` has the test steps. The task stays open, because a person must do the test. CI now limits the time of the browser download |
| 2026-12-31 | [LABELS-12](https://github.com/stellar-readback/readback-labels/blob/main/ROADMAP.md) | Updated the labels with a corrected Spanish term. The task stays open |
| 2026-12-31 | WEB-24, WEB-26 | Prepared the configuration: `scripts/host-install.sh`, `vercel.json` and `docs/hosting.md`. A build with the Vercel tool passes, with the security headers in its output. The tasks stay open, because a person must choose the host, make the account and start the first deployment |
| 2026-12-31 | WEB-24, WEB-26 | The project owner chose the free plan of Vercel. The page is online at <https://stellar-readback.vercel.app>. Checked there: HTTPS, the security headers, three examples and one pasted transaction. WEB-24 stays open for D16. WEB-26 stays open because its reviews and WEB-25 are not complete |
| 2026-12-31 | WEB-30 | Showed path payments and offers in three languages. Added the network and approval cautions |
| 2026-12-31 | [CORE-39](https://github.com/stellar-readback/readback-core/blob/main/ROADMAP.md) | CI tests with the branch of a sibling repo when that repo has an open pull request from a branch with the same name |
| 2026-12-31 | [LABELS-24](https://github.com/stellar-readback/readback-labels/blob/main/ROADMAP.md) | Updated the label data: 22 label files |
| 2026-12-31 | - | Contributors do not change this file now. Added setup steps, a picture or an example, and links to the README and `CONTRIBUTING.md` |
| 2027-01-01 | None | Solved issues `#20`–`#23`: localized `not-found.tsx`, three-language `<noscript>`, named `setOptions` titles with `masterWeight: 0`/`auth_immutable` facts, and plain-text copy button |
