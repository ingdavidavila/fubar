/**
 * Pure helpers for the on-device error log and the "problem report" text.
 * Nothing in here touches the network or storage. The report deliberately
 * contains no player names or game contents, only technical details.
 */
export interface LogEntry {
  time: string; // ISO timestamp of the most recent occurrence
  source: string; // render | js | fatal | promise | storage | audio | haptics ...
  message: string;
  stack?: string;
  count: number; // identical consecutive errors are collapsed
}

export const LOG_VERSION = 1;
export const MAX_ENTRIES = 20;
const MAX_MESSAGE = 500;
const MAX_STACK_LINES = 20;
const MAX_STACK_CHARS = 2500;

export function describeError(err: unknown): { message: string; stack?: string } {
  if (err instanceof Error) return { message: err.message || err.name, stack: err.stack };
  if (typeof err === 'string') return { message: err };
  if (err === undefined || err === null) return { message: 'Unknown error' };
  try {
    return { message: JSON.stringify(err) };
  } catch {
    return { message: String(err) };
  }
}

function clip(s: string, n: number): string {
  return s.length > n ? s.slice(0, n) + '…' : s;
}

function clipStack(stack: string): string {
  return clip(stack.split('\n').slice(0, MAX_STACK_LINES).join('\n'), MAX_STACK_CHARS);
}

export function makeEntry(source: string, err: unknown, now: Date = new Date()): LogEntry {
  const { message, stack } = describeError(err);
  return {
    time: now.toISOString(),
    source,
    message: clip(message, MAX_MESSAGE),
    ...(stack ? { stack: clipStack(stack) } : {}),
    count: 1,
  };
}

/** Appends an entry (oldest first), collapsing repeats and keeping only the newest MAX_ENTRIES. */
export function addEntry(list: readonly LogEntry[], entry: LogEntry): LogEntry[] {
  const last = list[list.length - 1];
  if (last && last.source === entry.source && last.message === entry.message) {
    return [...list.slice(0, -1), { ...last, time: entry.time, count: last.count + entry.count }];
  }
  return [...list, entry].slice(-MAX_ENTRIES);
}

/** Combines entries already saved on the device with ones logged since launch. */
export function mergeEntries(stored: readonly LogEntry[], live: readonly LogEntry[]): LogEntry[] {
  return live.reduce<LogEntry[]>((acc, e) => addEntry(acc, e), [...stored]);
}

export function encodeEntries(entries: readonly LogEntry[]): string {
  return JSON.stringify({ version: LOG_VERSION, entries });
}

export function decodeEntries(raw: string | null): LogEntry[] {
  if (!raw) return [];
  try {
    const d = JSON.parse(raw);
    if (!d || d.version !== LOG_VERSION || !Array.isArray(d.entries)) return [];
    return d.entries
      .filter(
        (e: any) =>
          e && typeof e.time === 'string' && typeof e.source === 'string' &&
          typeof e.message === 'string' && Number.isInteger(e.count) && e.count >= 1,
      )
      .map((e: any): LogEntry => ({
        time: e.time.slice(0, 40),
        source: e.source.slice(0, 40),
        message: clip(e.message, MAX_MESSAGE),
        ...(typeof e.stack === 'string' ? { stack: clipStack(e.stack) } : {}),
        count: e.count,
      }))
      .slice(-MAX_ENTRIES);
  } catch {
    return [];
  }
}

export function formatReport(
  entries: readonly LogEntry[],
  info: Record<string, string>,
  now: Date = new Date(),
): string {
  const lines = ['FUBAR problem report', `Created: ${now.toISOString()}`];
  for (const [k, v] of Object.entries(info)) lines.push(`${k}: ${v}`);
  lines.push('', entries.length ? `Errors logged on this device (${entries.length}):` : 'No errors have been logged on this device.');
  entries.forEach((e, i) => {
    lines.push('', `[${i + 1}] ${e.time} · ${e.source}${e.count > 1 ? ` · x${e.count}` : ''}`, e.message);
    if (e.stack) lines.push(e.stack);
  });
  lines.push('', 'This report contains technical details only. It has no player names or game contents.');
  return lines.join('\n');
}
