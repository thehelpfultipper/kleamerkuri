import React from 'react';
import { withPrefix } from 'gatsby';
import type { GatsbySSR } from 'gatsby';
import Layout from './src/components/Layout';

export const wrapPageElement: GatsbySSR['wrapPageElement'] = ({ element, props }) => (
  <Layout {...props}>{element}</Layout>
);

export const onRenderBody: GatsbySSR['onRenderBody'] = ({
  pathname,
  setHeadComponents,
  setHtmlAttributes,
  setPreBodyComponents,
}) => {
  const isHome = pathname === '/' || pathname === withPrefix('/');
  setHtmlAttributes({ lang: 'en' });
  setHeadComponents([
    <meta key="theme-color" name="theme-color" content="#ece8f0" />,
    isHome && (
      <link
        key="portrait"
        rel="preload"
        as="image"
        type="image/svg+xml"
        href={withPrefix('/klea-portrait.svg')}
      />
    ),
  ]);

  setPreBodyComponents([
    <script
      key="motion-select"
      dangerouslySetInnerHTML={{
        __html: `
            (function() {
              var reduced = false;
              try {
                var stored = window.localStorage.getItem('motion');
                reduced = stored
                  ? stored === 'reduced'
                  : window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              } catch (e) {
                reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              }
              document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
              if (reduced) document.documentElement.dataset.portrait = 'still';
            })();
          `.trim(),
      }}
    />,
    <script
      key="theme-select"
      dangerouslySetInnerHTML={{
        __html: `
            (function() {
              try {
                // try to use stored preference first
                const stored = window.localStorage.getItem('theme');
                if (stored === 'light' || stored === 'dark') {
                  document.documentElement.setAttribute('data-bs-theme', stored);
                  return;
                }
                // fallback to system preference
                if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
                  document.documentElement.setAttribute('data-bs-theme', 'dark');
                  return;
                }
                // final fallback
                document.documentElement.setAttribute('data-bs-theme', 'light');
              } catch (e) {
                // If anything fails, don't crash page render. Use a safe fallback (light).
                document.documentElement.setAttribute('data-bs-theme', 'light');
              }
            })();
          `.trim(),
      }}
    />,
  ]);
};
