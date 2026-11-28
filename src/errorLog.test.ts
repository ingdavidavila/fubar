import { describe, expect, it } from 'vitest';
import {
  MAX_ENTRIES, addEntry, decodeEntries, describeError, encodeEntries, formatReport, makeEntry, mergeEntries,
} from './errorLog';

const T = new Date('2026-11-28T10:00:00Z');

describe('describeError', () => {
  it('handles Error, string, null and odd objects', () => {
    expect(describeError(new Error('boom')).message).toBe('boom');
    expect(describeError('plain').message).toBe('plain');
    expect(describeError(undefined).message).toBe('Unknown error');
    expect(describeError({ a: 1 }).message).toBe('{"a":1}');
    const circ: any = {}; circ.self = circ;
    expect(typeof describeError(circ).message).toBe('string');
  });
});

describe('makeEntry', () => {
  it('truncates huge messages and stacks', () => {
    const e = new Error('x'.repeat(5000));
    e.stack = Array.from({ length: 100 }, (_, i) => `at fn${i} (file.js:${i})`).join('\n');
    const entry = makeEntry('js', e, T);
    expect(entry.message.length).toBeLessThanOrEqual(501);
    expect(entry.stack!.split('\n').length).toBeLessThanOrEqual(20);
    expect(entry.time).toBe(T.toISOString());
  });
});

describe('addEntry', () => {
  it('collapses identical consecutive errors into a count', () => {
    let list = addEntry([], makeEntry('audio', 'no sound', T));
    list = addEntry(list, makeEntry('audio', 'no sound', new Date('2026-11-28T10:05:00Z')));
    list = addEntry(list, makeEntry('audio', 'no sound', T));
    expect(list).toHaveLength(1);
    expect(list[0].count).toBe(3);
  });
  it('keeps different errors separate and caps the log', () => {
    let list: ReturnType<typeof addEntry> = [];
    for (let i = 0; i < MAX_ENTRIES + 10; i++) list = addEntry(list, makeEntry('js', `err ${i}`, T));
    expect(list).toHaveLength(MAX_ENTRIES);
    expect(list[list.length - 1].message).toBe(`err ${MAX_ENTRIES + 9}`); // newest kept
    expect(list[0].message).toBe('err 10'); // oldest dropped
  });
});

describe('persistence', () => {
  it('round-trips', () => {
    const list = [makeEntry('js', new Error('a'), T), makeEntry('render', 'b', T)];
    expect(decodeEntries(encodeEntries(list))).toEqual(list);
  });
  it('rejects garbage, wrong versions and bad entries', () => {
    expect(decodeEntries(null)).toEqual([]);
    expect(decodeEntries('nope')).toEqual([]);
    expect(decodeEntries('{"version":9,"entries":[]}')).toEqual([]);
    const raw = JSON.stringify({ version: 1, entries: [{ time: 't', source: 's', message: 'ok', count: 1 }, { nope: true }, { time: 't', source: 's', message: 'x', count: 0 }] });
    expect(decodeEntries(raw)).toHaveLength(1);
  });
  it('merges stored and live entries', () => {
    const stored = [makeEntry('js', 'old', T)];
    const live = [makeEntry('js', 'old', T), makeEntry('js', 'new', T)];
    const merged = mergeEntries(stored, live);
    expect(merged.map((e) => [e.message, e.count])).toEqual([['old', 2], ['new', 1]]);
  });
});

describe('formatReport', () => {
  it('includes info, entries and the privacy note', () => {
    const text = formatReport([makeEntry('render', new Error('kaboom'), T)], { App: 'FUBAR 1.0.0', Platform: 'ios 26' }, T);
    expect(text).toContain('FUBAR problem report');
    expect(text).toContain('App: FUBAR 1.0.0');
    expect(text).toContain('render');
    expect(text).toContain('kaboom');
    expect(text).toContain('no player names');
  });
  it('says so when there are no errors', () => {
    expect(formatReport([], {}, T)).toContain('No errors have been logged');
  });
});
