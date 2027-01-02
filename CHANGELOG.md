# Changes

## 0.1.0 (not released)

- The pages Check, Label editor and Learn.
- Three examples that work with no network.
- English, Spanish and French.
- The page names a project only for a contract in the review of the labels, in main calls, permission lists and the label editor. For another contract with the same code, it shows a caution and draft status.
- Each result shows the network it used (mainnet for examples), and changing the network clears the previous result.
- When the RPC server cannot be reached for a pasted transaction or permission, the raw call is still shown alongside the network error.
- Cautions cover failed token scale requests, hidden struct/tuple members, different-payer approvals, unverified tokens, and unknown Stellar asset issuers in sentences (excluding out-of-bounds list positions from unlabelled counts), and `Add trustline` shows the asset code and issuer in both sentence and fields.
- Results show transaction conditions (fee, fee-bump payer/inner fee, memo or "No memo", time limits or "No time limit", ledger limits, sequence rules, and extra signers), explain classic operations (`payment`, `createAccount`, `changeTrust`, `setOptions`, `accountMerge`) with cautions and collapsible raw details, display recursive permission delegates, and show full sentences for all bundled contract intents across English, Spanish, and French.
- Overly long text is refused immediately without storing or sending it.
- The page asks before it sends a transaction hash, because a private key can look the same.
- The page says beside a value that it is 0, the largest number, or a time in the past.
- Contract interfaces are split into `data/interfaces.json` and loaded lazily only on `/editor`, while offline examples embed their own interfaces in `data/examples.json` so the Check page bundle drops ~152 KB.
- CI checks out and builds `readback-labels` so the label-bundle parity test runs automatically, and installs Chromium, Firefox, and WebKit for Playwright.
- Added a Cancel button while a reading is in flight (`WEB-21`), aborting open RPC requests while keeping the pasted text intact.
- Added factual end-ledger notes (in the past / approximate time from now, in English, Spanish, and French) beside `Expires (ledger)` fields and permission expiration ledgers for live transactions (`WEB-23`).
- On a slow connection, the page no longer loses a pasted text, a click or a selection that comes before the page is active.
- The sentence of each step is now a heading, so a person who uses a screen reader can move to it.
- New label data: a flash loan says that the part that is not repaid stays as a debt, and a lending pool says that the sentence shows action 1.
- A person who listens to the page now hears that cautions come after the values, can move between permissions by heading, and hears the function name with each "Full call".
- `docs/screen-reader-test.md` has the steps and a report form for a test with a screen reader.
- Updated the labels: Spanish now says "préstamo flash" for a flash loan.
- The site can now build on a host that downloads only this repo. `docs/hosting.md` has the steps.
- The page is online as a draft: <https://stellar-readback.vercel.app>.
- The page explains path payments and offers in three languages, and shows all actions of a lending pool call in the sentence.
- An operation type that this version does not know shows its raw contents.
- A pasted transaction says that the reader selected the network, because the transaction does not name it.
- A permission with no proof of who must approve has its own caution. Before, the page said that it did not know the step, also when it explained the same call.
- Label data for 22 label files.
- Simpler rules for contributors: one block of setup commands, and no change of `ROADMAP.md` in a pull request.
- The Learn page has six steps to copy a transaction from a wallet and check it. The check page links to them.
- Added `app/not-found.tsx` in three languages (`#20`), specific `setOptions` titles with `masterWeight: 0` and `auth_immutable` facts (`#22`), and browser-only plain-text copy button in `Result` (`#23`).
- The copied text has each caution that the page shows, and the page says when the browser does not permit the copy.
- The swap example and the label editor use an end date in 2040. The old date, January 1, 2027, is in the past.
