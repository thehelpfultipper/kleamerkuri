import React from 'react';
import ThemeToggle from './UI/ThemeToggle';
import { useMotion } from '../contexts/MotionContext';
import { portfolios } from '../helpers/variables';

const Footer: React.FC = () => {
  const { reduced, toggleReduced } = useMotion();

  return (
    <footer className="site-footer">
      <p>Klea Merkuri, Los Angeles. Eve uses AI, so check anything important.</p>
      <p>
        Earlier versions of this site: <a href={portfolios.km.v1}>version 1</a>,{' '}
        <a href={portfolios.km.v2}>version 2</a>.
      </p>
      <div className="site-footer__settings">
        <ThemeToggle />
        <button type="button" aria-pressed={reduced} onClick={toggleReduced}>
          Reduce motion
        </button>
      </div>
    </footer>
  );
};

export default Footer;
