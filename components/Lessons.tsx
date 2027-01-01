"use client";
import Link from "next/link";
import { useSettings } from "@/lib/settings";

export function Lessons() {
  const { t } = useSettings();
  return (
    <article className="lessons">
      <h1>{t.learn.title}</h1>
      <section id="copy">
        <h2>{t.learn.guide.title}</h2>
        <div>
          <ol className="guide">{t.learn.guide.steps.map((step) => <li key={step}>{step}</li>)}</ol>
          <p>{t.learn.guide.otherWallet}</p>
        </div>
      </section>
      {t.learn.sections.map(({ title, text }) => (
        <section key={title}>
          <h2>{title}</h2>
          <div>{text.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
        </section>
      ))}
      <Link className="button primary" href="/">{t.learn.cta}</Link>
    </article>
  );
}
