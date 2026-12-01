import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'gatsby';

const SECTIONS = [
  { id: 'eve', name: 'Ask Eve' },
  { id: 'work', name: 'Work' },
  { id: 'writing', name: 'Writing' },
  { id: 'background', name: 'Background' },
  { id: 'contact', name: 'Contact' },
];

interface HeaderProps {
  isHome: boolean;
}

const Header: React.FC<HeaderProps> = ({ isHome }) => {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isHome) {
      setCurrent('');
      return undefined;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const atEnd =
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      const passed = SECTIONS.filter(({ id }) => {
        const el = document.getElementById(id);
        return el && el.getBoundingClientRect().top < window.innerHeight * 0.4;
      });
      const active = atEnd ? SECTIONS[SECTIONS.length - 1] : passed[passed.length - 1];
      setCurrent(active?.id ?? '');
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [isHome]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="site-header">
      <Link to="/" className="site-header__name" onClick={() => setOpen(false)}>
        Klea Merkuri
      </Link>
      <button
        type="button"
        ref={buttonRef}
        className="site-header__menu"
        aria-expanded={open}
        aria-controls="site-nav"
        onClick={() => setOpen((value) => !value)}>
        Menu
      </button>
      <nav id="site-nav" className={open ? 'is-open' : undefined} aria-label="Primary">
        <ul>
          {SECTIONS.map(({ id, name }) => (
            <li key={id}>
              <Link
                to={`/#${id}`}
                aria-current={current === id ? 'true' : undefined}
                onClick={() => setOpen(false)}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
};

export default Header;
