// Scaffold for WEB-22. Not connected. No behaviour yet.
// Task: https://github.com/stellar-readback/readback-web/blob/main/ROADMAP.md#m3-reviews-quality-and-browsers
// What belongs here: the contract interfaces, in a file that only the label editor loads.
// `spec` is a part of `LabelFile` in `lib/labels.ts` now, so each page loads all interfaces.
// `scripts/labels.ts` must then write two data files. The example data gets the interfaces that it needs.

/** The key is the Wasm hash. The value is the list of base64 interface entries. */
export type Interfaces = Record<string, string[]>;

/** Planned function. It loads the file with `import()` when the editor needs it. The file is on the same server. */
export type LoadInterfaces = () => Promise<Interfaces>;
