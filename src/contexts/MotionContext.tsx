import React, { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';

interface IMotionContext {
  reduced: boolean;
  toggleReduced: () => void;
}

const MotionContext = createContext<IMotionContext>({ reduced: false, toggleReduced: () => {} });

export const useMotion = () => useContext(MotionContext);

const STORAGE_KEY = 'motion';

// gatsby-ssr.tsx sets the same attributes before the first paint.
const mark = (reduced: boolean) => {
  const root = document.documentElement;
  root.dataset.motion = reduced ? 'reduced' : 'full';
  // Once the still portrait is up it stays, so changing your mind doesn't replay the drawing.
  if (reduced) root.dataset.portrait = 'still';
};

/** The visitor's own choice wins over the system setting, and is remembered. */
export const MotionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stored = () => {
      try {
        return window.localStorage.getItem(STORAGE_KEY);
      } catch {
        return null;
      }
    };
    const sync = () => {
      const choice = stored();
      const next = choice ? choice === 'reduced' : query.matches;
      mark(next);
      setReduced(next);
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const toggleReduced = useCallback(() => {
    setReduced((previous) => {
      try {
        window.localStorage.setItem(STORAGE_KEY, previous ? 'full' : 'reduced');
      } catch {
        /* the choice still applies to this visit */
      }
      mark(!previous);
      return !previous;
    });
  }, []);

  return <MotionContext.Provider value={{ reduced, toggleReduced }}>{children}</MotionContext.Provider>;
};
