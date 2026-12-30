"use client";
import { useSyncExternalStore } from "react";
import type { PhrasePack } from "stellar-readback";
import { PHRASES } from "./labels.ts";
import { type Locale, LOCALES, type Messages, MESSAGES } from "./messages.ts";
import { type NetworkId, NETWORKS } from "./networks.ts";

// The language and the network are the only things that this site stores in the browser.
interface Settings { locale: Locale; network: NetworkId }
const FIRST: Settings = { locale: "en", network: "mainnet" };
const KEY = "readback-settings";
const listeners = new Set<() => void>();
let current: Settings | null = null;

function load(): Settings {
  if (current) return current;
  let stored: Partial<Settings> = {};
  try {
    stored = (JSON.parse(localStorage.getItem(KEY) ?? "null") ?? {}) as Partial<Settings>;
  } catch { /* storage can be blocked or damaged */ }
  const browser = navigator.language.slice(0, 2);
  const locale = [stored.locale, browser].find((value): value is Locale => value !== undefined && Object.hasOwn(LOCALES, value));
  const network = stored.network !== undefined && Object.hasOwn(NETWORKS, stored.network) ? stored.network : FIRST.network;
  current = { locale: locale ?? FIRST.locale, network };
  return current;
}

export function change(update: Partial<Settings>): void {
  current = { ...load(), ...update };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch { /* the choice then lasts for this visit */ }
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useSettings(): Settings & { t: Messages; pack: PhrasePack } {
  const settings = useSyncExternalStore(subscribe, load, () => FIRST);
  const pack = PHRASES[settings.locale] ?? PHRASES["en"];
  if (!pack) throw new Error("The English phrases are missing.");
  return { ...settings, t: MESSAGES[settings.locale], pack };
}
