"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  type DescriptorDocument, type FieldDescriptor, type FormatName, type FunctionDescriptor, type InvocationView, parseDescriptor, validateDescriptor,
} from "stellar-readback";
import { createRpcResolver } from "stellar-readback/rpc";
import { useActive } from "@/lib/active";
import {
  type Contract, openContract, pathToText, preview, specFromText, textToPath, textToWords, withFormat, wordsToText,
} from "@/lib/draft";
import { type Interfaces, loadInterfaces } from "@/lib/interfaces";
import { labelSource } from "@/lib/label-source";
import { LABELS } from "@/lib/labels";
import { NETWORKS } from "@/lib/networks";
import { useSettings } from "@/lib/settings";
import { Strip } from "./Call";

const FORMATS: FormatName[] = ["amount", "timestamp", "duration", "percent", "bool", "enum"];
const FILES = Object.entries(LABELS).sort(([, a], [, b]) => a.review.name.localeCompare(b.review.name));

interface Work { contract: Contract; document: DescriptorDocument; fn: string }

function openWork(id: string, hash: string, entries: Contract["entries"]): Work {
  const contract = openContract(id, hash, entries);
  const file = Object.hasOwn(LABELS, hash) ? LABELS[hash] : undefined;
  const document: DescriptorDocument = file ? structuredClone(file.descriptor) : { version: 1, wasm_hashes: [hash], functions: {} };
  return { contract, document, fn: Object.keys(document.functions)[0] ?? contract.functions[0]?.name ?? "" };
}

function openFile(hash: string, interfaces: Interfaces): Work | null {
  const file = Object.hasOwn(LABELS, hash) ? LABELS[hash] : undefined;
  const spec = Object.hasOwn(interfaces, hash) ? interfaces[hash] : undefined;
  return file && spec ? openWork(file.review.contracts[0] ?? "", hash, specFromText(spec)) : null;
}

/** Keeps the text of the person, because a half-written line has no place in the document. */
function Words({ id, values, onChange }: { id: string; values: Record<string, string>; onChange: (values: Record<string, string>) => void }) {
  const [text, setText] = useState(() => wordsToText(values));
  return (
    <textarea id={id} rows={4} value={text} aria-describedby={`${id}-hint`} onChange={(event) => { setText(event.target.value); onChange(textToWords(event.target.value)); }} />
  );
}

function Field({ field, inputs, addresses, onChange, onRemove, onUp }: {
  field: FieldDescriptor; inputs: string; addresses: string[];
  onChange: (field: FieldDescriptor) => void; onRemove: () => void; onUp?: () => void;
}) {
  const { t } = useSettings();
  const id = useId();
  const e = t.editor;
  const name = field.label || pathToText(field.path);
  const token = field.token && "path" in field.token ? pathToText(field.token.path) : "";
  return (
    <fieldset className="field">
      <legend>{name}</legend>
      <div>
        <label htmlFor={`${id}-path`}>{e.path}</label>
        <input id={`${id}-path`} className="mono" list={inputs} value={pathToText(field.path)} spellCheck={false} autoCapitalize="off"
          aria-describedby={`${inputs}-hint`} onChange={(event) => onChange({ ...field, path: textToPath(event.target.value) })} />
      </div>
      <div>
        <label htmlFor={`${id}-label`}>{e.label}</label>
        <input id={`${id}-label`} value={field.label} onChange={(event) => onChange({ ...field, label: event.target.value })} />
      </div>
      <div>
        <label htmlFor={`${id}-format`}>{e.format}</label>
        <select id={`${id}-format`} value={field.format ?? ""} onChange={(event) => onChange(withFormat(field, (event.target.value || undefined) as FormatName | undefined))}>
          <option value="">{e.plain}</option>
          {FORMATS.map((format) => <option key={format} value={format}>{e.formats[format]}</option>)}
        </select>
      </div>
      {field.format === "amount" && (
        <div>
          <label htmlFor={`${id}-token`}>{e.token}</label>
          <select id={`${id}-token`} value={token} onChange={(event) => onChange({ ...field, token: event.target.value ? { path: textToPath(event.target.value) } : { self: true } })}>
            <option value="">{e.self}</option>
            {[...new Set([...addresses, ...(token ? [token] : [])])].map((path) => <option key={path} value={path}>{path}</option>)}
          </select>
        </div>
      )}
      {field.format === "percent" && (
        <div>
          <label htmlFor={`${id}-decimals`}>{e.decimals}</label>
          <input id={`${id}-decimals`} type="number" min={0} max={38} value={field.decimals ?? 0} onChange={(event) => onChange({ ...field, decimals: Number(event.target.value) })} />
        </div>
      )}
      {field.format === "bool" && (["true", "false"] as const).map((key) => (
        <div key={key}>
          <label htmlFor={`${id}-${key}`}>{key === "true" ? e.yes : e.no}</label>
          <input id={`${id}-${key}`} value={field[key] ?? ""} onChange={(event) => onChange({ ...field, [key]: event.target.value })} />
        </div>
      ))}
      {field.format === "enum" && (
        <div>
          <label htmlFor={`${id}-values`}>{e.values}</label>
          <Words id={`${id}-values`} values={field.values ?? {}} onChange={(values) => onChange({ ...field, values })} />
          <p id={`${id}-values-hint`} className="hint">{e.valuesHint}</p>
        </div>
      )}
      <div className="actions">
        {onUp && <button type="button" onClick={onUp}>{e.up(name)}</button>}
        <button type="button" onClick={onRemove}>{e.remove(name)}</button>
      </div>
    </fieldset>
  );
}

export function Editor() {
  const { t, network } = useSettings();
  const e = t.editor;
  const id = useId();
  const active = useActive();
  const [interfaces, setInterfaces] = useState<Interfaces | null>(null);
  const [work, setWork] = useState<Work | null>(null);
  const [own, setOwn] = useState("");
  const [message, setMessage] = useState<"bad" | "missing" | "noInterface" | "network" | null>(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<InvocationView | null>(null);
  // React keeps the text of a field by its key, so each field gets a number that stays with it.
  const [keys, setKeys] = useState<number[]>([]);
  const selectionRef = useRef(0);

  useEffect(() => {
    let active = true;
    void loadInterfaces().then((loaded) => {
      if (!active) return;
      setInterfaces(loaded);
      if (selectionRef.current === 0) {
        const first = FILES[0]?.[0];
        if (first) setWork(openFile(first, loaded));
      }
    });
    return () => { active = false; };
  }, []);

  const rule = work && Object.hasOwn(work.document.functions, work.fn) ? work.document.functions[work.fn] : undefined;
  const fields = rule?.fields ?? [];
  const inputs = work?.contract.functions.find((item) => item.name === work.fn)?.inputs ?? [];
  const addresses = inputs.filter((input) => input.type === "address").map((input) => input.name);

  const text = useMemo(() => (work ? `${JSON.stringify(work.document, null, 2)}\n` : ""), [work]);
  const errors = useMemo(() => {
    if (!work) return [];
    const parsed = parseDescriptor(text);
    if (!parsed.ok) return parsed.errors.map((issue) => issue.message);
    return Object.entries(validateDescriptor(parsed.document, work.contract.entries).invalid)
      .flatMap(([fn, issues]) => issues.map((issue) => `${fn}: ${issue.path.join(".")} ${issue.message}`));
  }, [work, text]);

  useEffect(() => {
    let current = true;
    void (work ? preview(work.contract, work.document, work.fn) : Promise.resolve(null)).then((result) => { if (current) setView(result); });
    return () => { current = false; };
  }, [work]);

  const open = (next: Work | null): void => {
    setWork(next);
    setKeys([]);
    setMessage(null);
  };
  const chooseFile = (hash: string): void => {
    const token = ++selectionRef.current;
    if (interfaces) {
      open(openFile(hash, interfaces));
      return;
    }
    void loadInterfaces().then((loaded) => {
      setInterfaces(loaded);
      if (selectionRef.current === token) open(openFile(hash, loaded));
    });
  };
  const update = (next: FunctionDescriptor | null): void => {
    if (!work) return;
    const functions = { ...work.document.functions };
    if (next) functions[work.fn] = next;
    else Reflect.deleteProperty(functions, work.fn);
    setWork({ ...work, document: { ...work.document, functions } });
  };
  const setFields = (next: FieldDescriptor[]): void => { if (rule) update({ ...rule, fields: next }); };
  const keyOf = (index: number): number => keys[index] ?? index;
  const allKeys = fields.map((_, index) => keyOf(index));

  const load = async (): Promise<void> => {
    const contractId = own.trim();
    if (!/^C[A-Z2-7]{55}$/.test(contractId)) return setMessage("bad");
    setLoading(true);
    setMessage(null);
    try {
      const info = await createRpcResolver(NETWORKS[network]).contract(contractId);
      if (info.kind !== "wasm") setMessage("missing");
      else if (!info.spec) setMessage("noInterface");
      else {
        selectionRef.current++;
        open(openWork(contractId, info.wasmHash, info.spec));
      }
    } catch {
      setMessage("network");
    } finally {
      setLoading(false);
    }
  };

  const download = (): void => {
    if (!work) return;
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${work.contract.hash}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const matchedFile = work && Object.hasOwn(LABELS, work.contract.hash) ? LABELS[work.contract.hash] : undefined;
  const fileHash = work && matchedFile && labelSource(work.contract.id, matchedFile.review).kind === "listed"
    ? work.contract.hash
    : "";
  return (
    <div className="editor">
      <h1>{e.title}</h1>
      <p className="lead">{e.lead}</p>
      <section className="source">
        <div>
          <label htmlFor={`${id}-file`}>{e.choose}</label>
          <select id={`${id}-file`} value={fileHash} disabled={!active} onChange={(event) => chooseFile(event.target.value)}>
            {fileHash === "" && <option value="" />}
            {FILES.map(([hash, file]) => <option key={hash} value={hash}>{file.review.name}</option>)}
          </select>
        </div>
        <form onSubmit={(event) => { event.preventDefault(); void load(); }}>
          <label htmlFor={`${id}-own`}>{e.own}</label>
          <div className="actions">
            <input id={`${id}-own`} className="mono" value={own} disabled={!active} spellCheck={false} autoCapitalize="characters" autoComplete="off"
              aria-invalid={message !== null} aria-describedby={message ? `${id}-message` : undefined} onChange={(event) => setOwn(event.target.value)} />
            <button type="submit" disabled={!active || loading}>{loading ? e.loading : e.load}</button>
          </div>
          <div role="alert">{message && <p id={`${id}-message`} className="problem">{message === "network" ? t.problems.network : e[message]}</p>}</div>
        </form>
      </section>
      {work && (
        <div className="bench">
          <section>
            <label htmlFor={`${id}-fn`}>{e.fn}</label>
            <select id={`${id}-fn`} className="mono" value={work.fn} onChange={(event) => { setWork({ ...work, fn: event.target.value }); setKeys([]); }}>
              {work.contract.functions.map(({ name }) => <option key={name} value={name}>{Object.hasOwn(work.document.functions, name) ? `${name} ✓` : name}</option>)}
            </select>
            {!rule && <button type="button" className="primary" onClick={() => update({ intent: "", fields: inputs.map(({ name }) => ({ path: [name], label: name })) })}>{e.start}</button>}
            {rule && (
              <>
                <label htmlFor={`${id}-intent`}>{e.intent}</label>
                <input id={`${id}-intent`} value={rule.intent} aria-describedby={`${id}-intent-hint`} onChange={(event) => update({ ...rule, intent: event.target.value })} />
                <p id={`${id}-intent-hint`} className="hint">{e.intentHint}</p>
                <label htmlFor={`${id}-auth`}>{e.auth}</label>
                <select id={`${id}-auth`} value={rule.auth ? pathToText(rule.auth) : ""} aria-describedby={`${id}-auth-hint`}
                  onChange={(event) => {
                    const { auth: _old, ...rest } = rule;
                    void _old;
                    update(event.target.value ? { ...rest, auth: textToPath(event.target.value) } : rest);
                  }}>
                  <option value="">{e.authNone}</option>
                  {addresses.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
                <p id={`${id}-auth-hint`} className="hint">{e.authHint}</p>
                <h2>{e.fields}</h2>
                <p id={`${id}-inputs-hint`} className="hint">{e.pathHint}</p>
                <datalist id={`${id}-inputs`}>{inputs.map(({ name }) => <option key={name} value={name} />)}</datalist>
                {fields.map((field, index) => (
                  <Field key={`${work.contract.hash}-${work.fn}-${keyOf(index)}`} field={field} inputs={`${id}-inputs`} addresses={addresses}
                    onChange={(next) => setFields(fields.map((item, i) => (i === index ? next : item)))}
                    onRemove={() => { setKeys(allKeys.filter((_, i) => i !== index)); setFields(fields.filter((_, i) => i !== index)); }}
                    onUp={index === 0 ? undefined : () => {
                      const swap = <T,>(list: T[]): T[] => list.map((item, i) => (i === index - 1 ? list[index] as T : i === index ? list[index - 1] as T : item));
                      setKeys(swap(allKeys));
                      setFields(swap(fields));
                    }} />
                ))}
                <div className="actions">
                  <button type="button" onClick={() => {
                    const unused = inputs.find(({ name }) => !fields.some((field) => field.path[0] === name))?.name ?? inputs[0]?.name ?? "";
                    setKeys([...allKeys, Math.max(-1, ...allKeys) + 1]);
                    setFields([...fields, { path: [unused], label: unused }]);
                  }}>{e.add}</button>
                  <button type="button" onClick={() => { setKeys([]); update(null); }}>{e.removeFunction}</button>
                </div>
              </>
            )}
          </section>
          <section className="outcome">
            <h2>{e.preview}</h2>
            <p className="hint">{e.previewNote}</p>
            {view && <Strip view={view} />}
            <div role="status" className="checks">
              {errors.length === 0 ? <p>{e.valid}</p> : <><p><strong>{e.errors}</strong></p><ul>{errors.map((error, index) => <li key={index}>{error}</li>)}</ul></>}
            </div>
            <button type="button" className="primary" disabled={errors.length > 0} onClick={download}>{e.download}</button>
            <p className="hint">{e.next}</p>
            <details className="raw"><summary>{e.json}</summary><pre tabIndex={0}>{text}</pre></details>
          </section>
        </div>
      )}
    </div>
  );
}
