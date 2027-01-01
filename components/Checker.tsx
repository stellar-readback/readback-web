"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useActive } from "@/lib/active";
import { type Example, EXAMPLES } from "@/lib/examples";
import { classifyInput } from "@/lib/input";
import { type Outcome, readExample, readText } from "@/lib/reader";
import { useSettings } from "@/lib/settings";
import { Result } from "./Result";

const FIRST = EXAMPLES[0];

export function Checker() {
  const { t, network } = useSettings();
  const [text, setText] = useState("");
  const [example, setExample] = useState<Example | null>(FIRST ?? null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [fromUser, setFromUser] = useState(false);
  const [prevNetwork, setPrevNetwork] = useState(network);
  const active = useActive();
  const turn = useRef(0); // a slow answer must not replace a newer one
  const controller = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  const abortActive = (): void => {
    controller.current?.abort();
    controller.current = null;
  };

  if (prevNetwork !== network) {
    setPrevNetwork(network);
    setOutcome(null);
    setExample(null);
    setBusy(false);
  }

  useEffect(() => {
    abortActive();
    turn.current++;
  }, [network]);

  useEffect(() => () => abortActive(), []);

  const start = async (work: Promise<Outcome>): Promise<void> => {
    const mine = ++turn.current;
    try {
      const result = await work;
      if (mine !== turn.current) return;
      controller.current = null;
      setOutcome(result);
      setBusy(false);
    } catch {
      if (mine !== turn.current) return;
      controller.current = null;
      setBusy(false);
    }
  };

  // The page opens with an example, so that a visitor sees a result before they have a transaction.
  useEffect(() => {
    if (!FIRST) return;
    const mine = ++turn.current;
    void readExample(FIRST).then((result) => {
      if (mine !== turn.current) return;
      setOutcome(result);
      setBusy(false);
    });
  }, []);

  useEffect(() => {
    if (!fromUser || busy || !outcome) return;
    if (outcome.ok) heading.current?.focus();
    else field.current?.focus();
  }, [outcome, busy, fromUser]);

  const reset = (): void => {
    abortActive();
    turn.current++;
    setOutcome(null);
    setExample(null);
    setBusy(false);
  };

  const cancel = (): void => {
    abortActive();
    turn.current++;
    setBusy(false);
  };

  const edit = (value: string): void => {
    const { kind } = classifyInput(value);
    if (kind === "secret" || kind === "too_long") {
      setText("");
      reset();
      setFromUser(true);
      setOutcome({ ok: false, problem: kind });
      return;
    }
    setText(value);
    reset(); // an old result must not stay beside new text
  };

  const submit = (sendHash = false): void => {
    reset();
    const active = new AbortController();
    controller.current = active;
    setFromUser(true);
    setBusy(true);
    void start(readText(text, network, sendHash, active.signal));
  };

  const clear = (): void => {
    edit("");
    field.current?.focus();
  };

  const show = (chosen: Example): void => {
    reset();
    setText("");
    setExample(chosen);
    setFromUser(true);
    void start(readExample(chosen));
  };

  const problem = outcome && !outcome.ok ? outcome.problem : null;
  return (
    <>
      <section className="desk">
        <h1>{t.check.title}</h1>
        <p className="lead">{t.check.lead}</p>
        <form onSubmit={(event) => { event.preventDefault(); submit(); }}>
          <label htmlFor="input">{t.check.field}</label>
          <textarea
            id="input" ref={field} value={text} disabled={!active} rows={4} spellCheck={false} autoComplete="off" autoCapitalize="off" autoCorrect="off"
            aria-describedby={problem ? "problem hint" : "hint"} aria-invalid={problem !== null && problem !== "hash"}
            onChange={(event) => edit(event.target.value)}
          />
          <p id="hint" className="hint">{t.check.hint}</p>
          <div role="alert">{problem && <p id="problem" className="problem">{t.problems[problem]}</p>}</div>
          <div className="actions">
            {problem === "hash" ? (
              <>
                <button type="button" className="primary" onClick={clear}>{t.check.hashNo}</button>
                <button type="button" onClick={() => submit(true)}>{t.check.hashYes}</button>
              </>
            ) : (
              <>
                <button type="submit" className="primary" disabled={!active || busy}>{busy ? t.check.working : t.check.button}</button>
                {busy && <button type="button" onClick={cancel}>{t.check.cancel}</button>}
                {!busy && text !== "" && <button type="button" onClick={clear}>{t.check.clear}</button>}
              </>
            )}
          </div>
        </form>
        <p className="how"><Link href="/learn#copy">{t.check.how}</Link></p>
        <div className="examples">
          <p id="examples">{t.check.examples}</p>
          <ul aria-labelledby="examples">
            {EXAMPLES.map((item) => (
              <li key={item.id}><button type="button" disabled={!active} aria-pressed={example?.id === item.id} onClick={() => show(item)}>{t.check.example[item.id]}</button></li>
            ))}
          </ul>
        </div>
      </section>
      <p className="visually-hidden" role="status">{busy ? t.check.working : ""}</p>
      {outcome?.ok && (
        <section className="reading" aria-labelledby="reading">
          <h2 id="reading" ref={heading} tabIndex={-1}>{t.result.title}</h2>
          {example && <p className="notice">{t.check.exampleNote}</p>}
          <Result reading={outcome.reading} />
        </section>
      )}
      <p className="privacy">{t.check.privacy}</p>
    </>
  );
}
