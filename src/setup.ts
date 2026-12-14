import { RECOMMENDED_MIN_PLAYERS } from './engine/game';

/** Rules for the player setup screen, kept separate from the UI so they can be tested. */
export const MIN_PLAYERS_TO_START = 2;
export const MIN_ROWS = 2; // you can't delete below this many rows

export interface SetupStatus {
  count: number; // rows that have a name typed in
  canStart: boolean;
  message: string; // plain-English hint shown above the Start button
}

export function setupStatus(names: readonly string[]): SetupStatus {
  const count = names.filter((n) => n.trim().length > 0).length;
  const canStart = count >= MIN_PLAYERS_TO_START;
  let message: string;
  if (count === 0) message = `Type a name for at least ${MIN_PLAYERS_TO_START} players to start.`;
  else if (!canStart) message = 'Add one more name to start.';
  else if (count < RECOMMENDED_MIN_PLAYERS) message = `${count} players ready. Works best with ${RECOMMENDED_MIN_PLAYERS}+.`;
  else message = `${count} players ready.`;
  return { count, canStart, message };
}

/** Removes row `index`. Never goes below MIN_ROWS, and ignores bad indexes. */
export function removeRow<T>(rows: readonly T[], index: number): T[] {
  if (rows.length <= MIN_ROWS || index < 0 || index >= rows.length) return [...rows];
  return rows.filter((_, i) => i !== index);
}
