"use client";

import Link from "next/link";
import { useSettings } from "@/lib/settings";

export default function NotFound() {
  const { t } = useSettings();
  return (
    <section className="not-found">
      <h1>{t.notFound.title}</h1>
      <p>{t.notFound.text}</p>
      <p>
        <Link href="/">{t.notFound.link}</Link>
      </p>
    </section>
  );
}
