import { describe, expect, it } from 'vitest';
import { CARD_ASPECT, gameLayout } from './layout';

describe('gameLayout', () => {
  it('leaves phones exactly as they were (card = min(width-100, 46% of height / aspect, 280))', () => {
    for (const [w, h] of [[390, 844], [393, 852], [430, 932], [375, 667], [440, 956]]) {
      const l = gameLayout(w, h);
      expect(l.tablet).toBe(false);
      expect(l.sideBySide).toBe(false);
      expect(l.contentMaxWidth).toBeUndefined();
      expect(l.cardW).toBe(Math.min(w - 100, (h * 0.46) / CARD_ASPECT, 280));
    }
  });

  it('treats iPads and tablets as tablets in both orientations', () => {
    for (const [w, h] of [[820, 1180], [1180, 820], [1024, 1366], [744, 1133], [600, 960]]) {
      expect(gameLayout(w, h).tablet).toBe(true);
    }
  });

  it('gives tablets bigger cards than phones, but never more than the cap or the screen', () => {
    const portrait = gameLayout(820, 1180);
    expect(portrait.cardW).toBeGreaterThan(280);
    expect(portrait.cardW).toBeLessThanOrEqual(440);
    expect(portrait.sideBySide).toBe(false);
    expect(portrait.cardW * CARD_ASPECT).toBeLessThanOrEqual(1180 * 0.5 + 0.001);
  });

  it('puts the card beside the details when a tablet is sideways, and the card still fits', () => {
    const l = gameLayout(1180, 820);
    expect(l.sideBySide).toBe(true);
    expect(l.cardW * CARD_ASPECT).toBeLessThanOrEqual(820 * 0.6 + 0.001);
    expect(l.cardW).toBeLessThanOrEqual(1180 * 0.4);
    expect(l.contentMaxWidth).toBe(1000);
  });

  it('never returns a non-positive card size', () => {
    for (const [w, h] of [[320, 480], [600, 600], [1366, 1024], [2064, 2752]]) {
      expect(gameLayout(w, h).cardW).toBeGreaterThan(0);
    }
  });
});
