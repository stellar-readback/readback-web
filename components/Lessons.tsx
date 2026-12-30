"use client";
import Link from "next/link";
import { useSettings } from "@/lib/settings";

export function Lessons() {
  const { t } = useSettings();
  return (
    <article className="lessons">
      <h1>{t.learn.title}</h1>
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
