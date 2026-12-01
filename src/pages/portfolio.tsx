import React from 'react';
import { Link, withPrefix } from 'gatsby';

// The project list lives on the home page. Old links to /portfolio land there.
export default function PortfolioPage() {
  return (
    <section className="plain">
      <h1>Work has moved</h1>
      <p>
        Every project is on the home page now. <Link to="/#work">Go to Work</Link>
      </p>
    </section>
  );
}

export function Head() {
  return (
    <>
      <title>Work has moved | Klea Merkuri</title>
      <meta name="robots" content="noindex" />
      <link rel="canonical" href="https://thehelpfultipper.com/kleamerkuri/" />
      <meta httpEquiv="refresh" content={`0; url=${withPrefix('/')}#work`} />
    </>
  );
}
