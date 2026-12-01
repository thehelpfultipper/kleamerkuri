import React from 'react';
import { withPrefix } from 'gatsby';

const PORTRAIT_ALT =
  'Pen drawing of Klea Merkuri: long wavy hair, dark at the roots and silver below, looking straight at you.';

const Hero: React.FC = () => (
  <section
    className="hero"
    aria-labelledby="hero-title">
    <div className="hero__portrait">
      <span
        className="hero__frame"
        data-pen-portrait>
        <img
          className="hero__drawing"
          src={withPrefix('/klea-portrait.svg')}
          width={420}
          height={516}
          alt={PORTRAIT_ALT}
        />
        <img
          className="hero__still"
          src={withPrefix('/klea-portrait-still.svg')}
          width={420}
          height={516}
          alt={PORTRAIT_ALT}
          loading="lazy"
        />
      </span>
    </div>
    <div className="hero__say">
      <h1 id="hero-title">I keep building the thing that was bugging me.</h1>
      <p>
        Product engineer in Los Angeles, currently at Finance of America. I design and ship web and
        mobile products, and the tools behind them.
      </p>
    </div>
  </section>
);

export default Hero;
