import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { graphql, useStaticQuery } from 'gatsby';
import Hero from './Hero';
import EveSentence, { IAsk } from './EveSentence';
import Work from './Work';
import Writing from './Writing';
import Background from './Background';
import Contact from './Contact';
import usePen from '../hooks/use-pen';
import { useMotion } from '../contexts/MotionContext';
import { useChatbotContext } from '../contexts/ChatbotContext';
import { arrangePage, IArrangedPage } from '../helpers/eve-arrange';
import { IEveProjectMatch, getExchanges } from '../helpers/eve-discovery';
import { describeQuestion, promptById } from '../helpers/eve-ask';
import { EMAIL_PATTERN } from '../hooks/use-chatbot';
import { slideRows } from '../helpers/slide-rows';
import { goToSection } from '../helpers/go-to-section';

export interface IEveView {
  heading: string;
  page: IArrangedPage;
}

/** A reply that arrived after the reader had moved on. */
interface IWaiting {
  heading: string;
  answer: string;
}

const LONG_WAIT_MS = 8000;
const LATEST_COUNT = 3;

/** "2026-10-27" → "October 2026". */
const monthOf = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

const STATUS = {
  looking: 'Eve is looking through the work.',
  stillLooking: 'Eve is still looking. This can take half a minute.',
  oneAtATime: 'Eve is still on your last question. Ask again when she’s done.',
  failed: 'Eve couldn’t answer just now. Nothing below has changed. Try again in a minute.',
  answeredHere: 'Eve answered here. The work below hasn’t moved.',
  restored: 'Back to Klea’s order.',
};

/** Still looking at the question, and not busy with something else. */
const isWithQuestion = (askedFrom: Element | null) => {
  const form = document.querySelector('[data-pen-sentence]')?.getBoundingClientRect();
  const inView = Boolean(form && form.bottom > 56 && form.top < window.innerHeight);
  const active = document.activeElement;
  return inView && (active === askedFrom || active === document.body);
};

const Home: React.FC = () => {
  const data = useStaticQuery(graphql`
    query HomeData {
      allProjectsJson(sort: { meta: { date: DESC } }) {
        nodes {
          title
          impact
          image
          description
          meta {
            category
            date
          }
          links {
            blog
            demo
          }
        }
      }
      products: allFile(
        filter: { sourceInstanceName: { eq: "data" }, name: { eq: "products" } }
      ) {
        nodes {
          childDataJson {
            products {
              title
              description
              links {
                blog
                demo
              }
            }
          }
        }
      }
    }
  `);

  const projects = useMemo<IEveProjectMatch[]>(() => {
    const listed: IEveProjectMatch[] = data.allProjectsJson.nodes;
    const products = (data.products.nodes[0]?.childDataJson?.products ?? []).map(
      (product: Omit<IEveProjectMatch, 'meta'>) => ({ ...product, meta: { category: [] } }),
    );
    const titles = new Set(listed.map(({ title }) => title));
    // VersoID and friends are in both files; the project entry wins.
    const seen = new Set(listed.flatMap(({ links }) => [links.demo, links.blog]).filter(Boolean));
    return [
      ...listed,
      ...products.filter(
        (p: IEveProjectMatch) =>
          !titles.has(p.title) && !(p.links.demo && seen.has(p.links.demo)),
      ),
    ];
  }, [data]);

  const pageRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const strandRef = useRef<SVGPathElement>(null);
  const { reduced } = useMotion();
  const { messages, sendMessage, clearSession } = useChatbotContext();
  const [view, setView] = useState<IEveView | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [waiting, setWaiting] = useState<IWaiting | null>(null);
  const [askedHere, setAskedHere] = useState(false);
  const layoutKey = view ? `${view.heading}:${view.page.matches.map((m) => m.title).join()}` : 'klea';
  const { search, release } = usePen(
    { page: pageRef, path: pathRef, strand: strandRef },
    reduced,
    layoutKey,
  );

  const focusWork = useCallback(() => {
    goToSection('work', { reduced, remember: false });
  }, [reduced]);

  /** The page, its status and the focus change together. */
  const show = useCallback(
    (next: IEveView | null, message: string, moveFocus = false) => {
      const update = () => {
        release();
        flushSync(() => {
          setView(next);
          setStatus(message);
        });
        if (!moveFocus) return;
        const heading = document.getElementById('work-title');
        if (heading) {
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      };
      slideRows(update, reduced);
    },
    [reduced, release],
  );

  const redraw = useCallback(
    (heading: string, page: IArrangedPage) => {
      const next = { heading, page };
      const count = page.matches.length;
      show(
        next,
        `Done. ${count} ${count === 1 ? 'project' : 'projects'} moved to the front${
          page.gaps.length ? `, ${page.gaps.length} ${page.gaps.length === 1 ? 'gap' : 'gaps'} noted` : ''
        }.`,
        true,
      );
      window.history.pushState({ ...window.history.state, eve: next }, '');
      focusWork();
    },
    [focusWork, show],
  );

  const present = useCallback(
    (heading: string, answer: string) => {
      const page = arrangePage(answer, projects);
      setWaiting(null);
      if (!page.matches.length) {
        // Nothing to reorder: answer beside the question and leave the work alone.
        release();
        setNote(answer);
        setStatus(STATUS.answeredHere);
        return;
      }
      redraw(heading, page);
    },
    [projects, redraw, release],
  );

  /**
   * The newest work, straight from the dates the site is built with. Asking the model meant
   * answering from whatever was last synced, and that answer was cached long after it went stale.
   */
  const showLatest = useCallback(() => {
    if (busy) {
      setStatus(STATUS.oneAtATime);
      return;
    }
    const newest = projects
      .filter((project): project is IEveProjectMatch & { meta: { date: string } } => Boolean(project.meta.date))
      .sort((a, b) => b.meta.date.localeCompare(a.meta.date))
      .slice(0, LATEST_COUNT);
    if (!newest.length) return;
    setWaiting(null);
    setAskedHere(true);
    setNote('');
    redraw('Klea’s latest work', {
      lead: 'Newest first.',
      gaps: [],
      matches: newest.map(({ title, meta }) => ({ title, note: `Finished ${monthOf(meta.date)}.` })),
      rest: projects.map(({ title }) => title).filter((title) => !newest.some((p) => p.title === title)),
    });
  }, [busy, projects, redraw]);

  const ask = useCallback(
    async ({ heading, query }: IAsk) => {
      if (busy) {
        setStatus(STATUS.oneAtATime);
        return;
      }
      const askedFrom = document.activeElement;
      setBusy(true);
      setWaiting(null);
      setAskedHere(true);
      setNote('');
      setStatus(STATUS.looking);
      // Bring the sentence up so the searching line and its status are both in view.
      document.getElementById('eve')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
      search();
      const longWait = window.setTimeout(() => setStatus(STATUS.stillLooking), LONG_WAIT_MS);
      const reply = await sendMessage(query);
      window.clearTimeout(longWait);

      const answer = reply && !reply.failed ? reply.text : '';
      if (!isWithQuestion(askedFrom)) {
        // They've moved on. Say it's ready and let them choose when to go back.
        release();
        setStatus('');
        setWaiting({ heading, answer });
      } else if (answer) {
        present(heading, answer);
      } else {
        release();
        setStatus(reply ? STATUS.failed : STATUS.oneAtATime);
      }
      setBusy(false);
    },
    [busy, present, reduced, release, search, sendMessage],
  );

  const seeWaiting = useCallback(() => {
    if (!waiting) return;
    if (!arrangePage(waiting.answer, projects).matches.length) {
      goToSection('eve', { reduced, remember: false });
    }
    present(waiting.heading, waiting.answer);
  }, [present, projects, reduced, waiting]);

  const restore = useCallback(() => {
    show(null, STATUS.restored, true);
    window.history.pushState({ ...window.history.state, eve: null }, '');
    focusWork();
  }, [focusWork, show]);

  // Browser Back undoes a redraw.
  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const next: IEveView | null = event.state?.eve ?? null;
      if (next?.heading === view?.heading) return;
      show(next, next ? next.heading : STATUS.restored);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [show, view]);

  // In-page links keep Eve's order and move focus along with the scroll.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href*="#"]');
      if (!link || link.origin !== window.location.origin) return;
      if (link.pathname.replace(/\/$/, '') !== window.location.pathname.replace(/\/$/, '')) return;
      if (!goToSection(link.hash.slice(1), { reduced })) return;
      event.preventDefault();
    };
    // Capture: run before Gatsby's Link handles it.
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [reduced]);

  const last = useMemo(() => {
    if (askedHere || view) return null;
    const exchanges = getExchanges(messages).filter(
      ({ question, answer }) =>
        answer &&
        question !== promptById('contact') &&
        // Older visits asked the model for the latest work; that answer may be out of date now.
        question !== promptById('recent') &&
        !EMAIL_PATTERN.test(answer),
    );
    const latest = exchanges[exchanges.length - 1];
    return latest ? { heading: describeQuestion(latest.question), answer: latest.answer } : null;
  }, [askedHere, messages, view]);

  return (
    <div className="home" ref={pageRef}>
      <svg className="pen-thread" aria-hidden="true" focusable="false">
        <path ref={strandRef} d="" />
        <path ref={pathRef} d="" />
      </svg>
      <Hero />
      <EveSentence
        busy={busy}
        status={status}
        note={note}
        last={last}
        waiting={waiting}
        onSeeWaiting={seeWaiting}
        onDismissWaiting={() => {
          setWaiting(null);
          setAskedHere(false);
        }}
        onAsk={ask}
        onLatest={showLatest}
        onResume={() => {
          setAskedHere(true);
          if (last) present(last.heading, last.answer);
        }}
        onForget={clearSession}
      />
      <Work view={view} projects={projects} busy={busy} onRestore={restore} />
      <Background />
      <Writing />
      <Contact />
    </div>
  );
};

export default Home;
