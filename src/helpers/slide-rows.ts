const DURATION_MS = 400;

const rowTops = () =>
  new Map(
    Array.from(document.querySelectorAll<HTMLElement>('.project')).map((row) => [
      row.id,
      row.getBoundingClientRect().top,
    ]),
  );

/**
 * Runs an update, then slides each row that moved from its old place to its new one.
 * Only the text moves: the pen measures the marks, so they must already be where they belong.
 */
export const slideRows = (update: () => void, reduced: boolean) => {
  const before = rowTops();
  update();
  if (reduced) return;

  rowTops().forEach((top, id) => {
    const from = before.get(id);
    const text = document.getElementById(id)?.querySelector<HTMLElement>('.project__text');
    if (from === undefined || !text?.animate) return;
    const distance = Math.max(-window.innerHeight, Math.min(window.innerHeight, from - top));
    if (Math.abs(distance) < 2) return;
    text.animate([{ transform: `translateY(${distance}px)` }, { transform: 'none' }], {
      duration: DURATION_MS,
      easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)',
    });
  });
};
