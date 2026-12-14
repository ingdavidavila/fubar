import { describe, expect, it } from 'vitest';
import { MIN_ROWS, removeRow, setupStatus } from './setup';

describe('setupStatus', () => {
  it('cannot start with no names, and says what to do', () => {
    const s = setupStatus(['', '', '   ']);
    expect(s.canStart).toBe(false);
    expect(s.count).toBe(0);
    expect(s.message).toMatch(/at least 2/);
  });
  it('needs one more name when only one is typed', () => {
    const s = setupStatus(['Ava', '', '']);
    expect(s.canStart).toBe(false);
    expect(s.message).toBe('Add one more name to start.');
  });
  it('can start with two names and notes it works best with 6+', () => {
    const s = setupStatus(['Ava', 'Ben']);
    expect(s.canStart).toBe(true);
    expect(s.message).toMatch(/2 players ready/);
    expect(s.message).toMatch(/6\+/);
  });
  it('is quiet about the recommendation at 6 or more', () => {
    const s = setupStatus(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    expect(s.canStart).toBe(true);
    expect(s.message).toBe('7 players ready.');
  });
  it('ignores blank and whitespace-only rows', () => {
    expect(setupStatus([' ', 'Ava', '\t', 'Ben']).count).toBe(2);
  });
});

describe('removeRow', () => {
  it('removes the chosen row', () => {
    expect(removeRow(['a', 'b', 'c'], 1)).toEqual(['a', 'c']);
  });
  it('never goes below the minimum number of rows', () => {
    expect(removeRow(['a', 'b'], 0)).toEqual(['a', 'b']);
    expect(MIN_ROWS).toBe(2);
  });
  it('ignores out-of-range indexes and does not change the original', () => {
    const rows = ['a', 'b', 'c'];
    expect(removeRow(rows, 5)).toEqual(rows);
    expect(removeRow(rows, -1)).toEqual(rows);
    removeRow(rows, 0);
    expect(rows).toEqual(['a', 'b', 'c']);
  });
});
