interface IOptions {
  reduced: boolean;
  /** Add to browser history, keeping whatever state is there. */
  remember?: boolean;
}

/** Scrolls to an in-page target and moves keyboard focus to it. Returns false if it isn't here. */
export const goToSection = (id: string, { reduced, remember = true }: IOptions): boolean => {
  const target = document.getElementById(decodeURIComponent(id));
  if (!target) return false;

  if (remember) window.history.pushState(window.history.state, '', `#${id}`);
  target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });

  const focusTarget =
    target.querySelector<HTMLElement>('[data-focus-first]') ??
    (target.matches('section') ? target.querySelector<HTMLElement>('h2') : null) ??
    target;
  if (!focusTarget.matches('input, textarea, a, button') && !focusTarget.hasAttribute('tabindex')) {
    focusTarget.tabIndex = -1;
  }
  focusTarget.focus({ preventScroll: true });
  return true;
};
