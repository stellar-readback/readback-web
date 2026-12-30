"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { type Locale, LOCALES } from "@/lib/messages";
import type { NetworkId } from "@/lib/networks";
import { change, useSettings } from "@/lib/settings";

const PAGES = [["/", "check"], ["/editor", "editor"], ["/learn", "learn"]] as const;

export function Frame({ children }: { children: ReactNode }) {
  const { t, locale, network } = useSettings();
  const path = usePathname();
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return (
    <>
      <a className="skip" href="#content">{t.skip}</a>
      <header>
        <Link href="/" className="name">Readback</Link>
        <nav aria-label={t.nav.label}>
          {PAGES.map(([href, key]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{t.nav[key]}</Link>
          ))}
        </nav>
        <div className="settings">
          <label>
            <span>{t.language}</span>
            <select value={locale} onChange={(event) => change({ locale: event.target.value as Locale })}>
              {Object.entries(LOCALES).map(([id, name]) => <option key={id} value={id} lang={id}>{name}</option>)}
            </select>
          </label>
          <label>
            <span>{t.network}</span>
            <select value={network} onChange={(event) => change({ network: event.target.value as NetworkId })}>
              <option value="mainnet">{t.networks.mainnet}</option>
              <option value="testnet">{t.networks.testnet}</option>
            </select>
          </label>
        </div>
      </header>
      <main id="content" tabIndex={-1}>{children}</main>
      <footer>
        <p>{t.footer}</p>
        {t.unreviewed && <p>{t.unreviewed}</p>}
      </footer>
    </>
  );
}
