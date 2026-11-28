import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Share } from 'react-native';
import appJson from '../app.json';
import {
  addEntry, decodeEntries, encodeEntries, formatReport, makeEntry, mergeEntries, type LogEntry,
} from './errorLog';

/**
 * On-device failure log. Errors are saved on the phone and are only ever sent
 * when the user taps "Send report" and picks where it goes. Nothing is uploaded.
 * This file must never log through itself on failure (that could loop).
 */
const KEY = 'fubar.errors.v1';

let entries: LogEntry[] = [];
let hydrated: Promise<void> | null = null;
let context: Record<string, string> = {};

function hydrate(): Promise<void> {
  return (hydrated ??= (async () => {
    try {
      entries = mergeEntries(decodeEntries(await AsyncStorage.getItem(KEY)), entries);
    } catch {}
  })());
}

async function persist(): Promise<void> {
  await hydrate();
  try {
    await AsyncStorage.setItem(KEY, encodeEntries(entries));
  } catch {}
}

/** Record a failure. Safe to call anywhere; never throws. */
export function logError(source: string, err: unknown): void {
  try {
    entries = addEntry(entries, makeEntry(source, err));
    void persist();
  } catch {}
}

export async function getEntries(): Promise<LogEntry[]> {
  await hydrate();
  return entries;
}

export async function clearEntries(): Promise<void> {
  await hydrate();
  entries = [];
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {}
}

/** Non-personal context shown in the report (screen, deck size). Never put player names here. */
export function setContext(patch: Record<string, string>): void {
  context = { ...context, ...patch };
}

export async function buildReport(): Promise<string> {
  return formatReport(await getEntries(), {
    App: `FUBAR ${appJson.expo.version}`,
    Platform: `${Platform.OS} ${Platform.Version}`,
    ...context,
  });
}

export type ShareOutcome = 'shared' | 'dismissed' | 'unsupported';

/** Opens the system share sheet so the user picks where the report goes. */
export async function shareReport(text: string): Promise<ShareOutcome> {
  try {
    const r = await Share.share({ message: text, title: 'FUBAR problem report' });
    return r.action === Share.dismissedAction ? 'dismissed' : 'shared';
  } catch {
    return 'unsupported';
  }
}

let installed = false;

/** Catches errors the React tree can't: uncaught JS errors and unhandled promise rejections. */
export function installGlobalHandlers(): void {
  if (installed) return;
  installed = true;
  try {
    const eu = (globalThis as any).ErrorUtils;
    if (eu?.setGlobalHandler) {
      const previous = eu.getGlobalHandler?.();
      eu.setGlobalHandler((error: unknown, isFatal?: boolean) => {
        logError(isFatal ? 'fatal' : 'js', error);
        // Give the write a moment to land before a fatal error ends the app.
        Promise.race([persist(), new Promise((r) => setTimeout(r, 1000))]).then(() => previous?.(error, isFatal));
      });
    }
    const w = globalThis as any;
    if (typeof w.addEventListener === 'function') {
      w.addEventListener('error', (ev: any) => logError('js', ev?.error ?? ev?.message));
      w.addEventListener('unhandledrejection', (ev: any) => logError('promise', ev?.reason));
    }
    // Production Hermes only: in development React Native shows its own warnings for these.
    const hermes = w.HermesInternal;
    if (!__DEV__ && hermes?.enablePromiseRejectionTracker) {
      hermes.enablePromiseRejectionTracker({
        allRejections: true,
        onUnhandled: (_id: number, error: unknown) => logError('promise', error),
      });
    }
  } catch {}
}
