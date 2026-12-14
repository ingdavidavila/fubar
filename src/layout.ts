/** Screen-size rules in one place. Phones keep their original sizes; tablets get bigger cards and a centred column. */
export const CARD_ASPECT = 1.4; // height / width, like a real poker card
export const CONTENT_MAX_WIDTH = 640; // readable column width on wide screens

export interface GameLayout {
  tablet: boolean; // iPad or Android tablet: shorter side is at least 600 points
  sideBySide: boolean; // tablet held sideways: card on the left, details on the right
  cardW: number;
  contentMaxWidth: number | undefined;
}

export function gameLayout(width: number, height: number): GameLayout {
  const tablet = Math.min(width, height) >= 600;
  const sideBySide = tablet && width > height;
  const cap = tablet ? 440 : 280;
  const cardW = sideBySide
    ? Math.min(width * 0.4, (height * 0.6) / CARD_ASPECT, cap)
    : Math.min(width - 100, (height * (tablet ? 0.5 : 0.46)) / CARD_ASPECT, cap);
  return { tablet, sideBySide, cardW, contentMaxWidth: tablet ? (sideBySide ? 1000 : CONTENT_MAX_WIDTH) : undefined };
}
