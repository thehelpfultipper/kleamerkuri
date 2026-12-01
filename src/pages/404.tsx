import React from 'react';
import { Link } from 'gatsby';

const NotFoundPage: React.FC = () => {
  return (
    <section className="plain" aria-labelledby="not-found-title">
      <h1 id="not-found-title">This page is not here.</h1>
      <p>It moved, or the link was wrong. That would bug me too.</p>
      <p>
        <Link to="/">Go to the home page</Link>
      </p>
    </section>
  );
};

export default NotFoundPage;
