import React from 'react';
import Header from './Header';
import Footer from './Footer';
import { ThemeProvider } from '../contexts/ThemeContext';
import { MotionProvider } from '../contexts/MotionContext';

interface LayoutProps {
  children: React.ReactNode;
  location?: {
    pathname: string;
  };
}

const isHomePage = (pathname: string) =>
  ['', '/kleamerkuri'].includes(pathname.replace(/\/$/, ''));

const Layout: React.FC<LayoutProps> = ({ children, location }) => {
  const isHome = isHomePage(location?.pathname ?? '/');

  return (
    <ThemeProvider>
      <MotionProvider>
        <a className="skip-link" href="#main">
          Skip to main content
        </a>
        <Header isHome={isHome} />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <Footer />
      </MotionProvider>
    </ThemeProvider>
  );
};

export default Layout;
