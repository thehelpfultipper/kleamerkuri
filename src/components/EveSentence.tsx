import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { buildAsk, buildRoleAsk } from '../helpers/eve-ask';
import { goToSection } from '../helpers/go-to-section';
import { useMotion } from '../contexts/MotionContext';

export interface IAsk {
  heading: string;
  query: string;
}

interface EveSentenceProps {
  busy: boolean;
  status: string;
  note: string;
  last: { heading: string } | null;
  waiting: { answer: string } | null;
  onSeeWaiting: () => void;
  onDismissWaiting: () => void;
  onAsk: (ask: IAsk) => void;
  onLatest: () => void;
  onResume: () => void;
  onForget: () => void;
}

const EveSentence: React.FC<EveSentenceProps> = ({
  busy,
  status,
  note,
  last,
  waiting,
  onSeeWaiting,
  onDismissWaiting,
  onAsk,
  onLatest,
  onResume,
  onForget,
}) => {
  const { reduced } = useMotion();
  const [text, setText] = useState('');
  const [role, setRole] = useState('');
  const [pasting, setPasting] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const roleRef = useRef<HTMLTextAreaElement>(null);
  const pasteRef = useRef<HTMLButtonElement>(null);
  const wasPasting = useRef(false);

  useEffect(() => {
    if (pasting) roleRef.current?.focus();
    else if (wasPasting.current) pasteRef.current?.focus();
    wasPasting.current = pasting;
  }, [pasting]);

  // Grows with what's typed, so a long ask wraps instead of scrolling sideways.
  // CSS field-sizing does this where supported; this covers the rest.
  useEffect(() => {
    const field = inputRef.current;
    if (!field || CSS.supports?.('field-sizing', 'content')) return;
    field.style.height = 'auto';
    field.style.height = `${field.scrollHeight}px`;
  }, [text, pasting]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (pasting) {
      if (role.trim()) onAsk(buildRoleAsk(role));
      else roleRef.current?.focus();
    } else if (text.trim()) onAsk(buildAsk(text));
    else inputRef.current?.focus();
  };

  return (
    <section className="eve" id="eve" aria-labelledby="eve-title">
      <h2 className="visually-hidden" id="eve-title">
        Ask Eve
      </h2>
      <form className="eve__form" data-pen-sentence onSubmit={submit}>
        <label htmlFor={pasting ? 'eve-role' : 'eve-ask'}>
          {pasting ? 'Show me why Klea is right for this role' : 'Show me why Klea is right for'}
        </label>
        <div className="eve__row">
          {pasting ? (
            <textarea
              id="eve-role"
              className="eve__role"
              ref={roleRef}
              data-focus-first
              rows={6}
              value={role}
              placeholder="Paste the job description"
              onChange={(event) => setRole(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setPasting(false);
                // A job description has line breaks, so Enter stays a line break.
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
            />
          ) : (
            <textarea
              id="eve-ask"
              className="eve__ask"
              ref={inputRef}
              data-focus-first
              rows={1}
              value={text}
              autoComplete="off"
              enterKeyHint="go"
              maxLength={300}
              placeholder="a role, a team"
              onChange={(event) => setText(event.target.value.replace(/\s*\n\s*/g, ' '))}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }}
            />
          )}
          <button type="submit" className="eve__go" aria-disabled={busy || undefined}>
            Redraw
          </button>
        </div>
      </form>

      <div className="eve__starts">
        <button
          type="button"
          ref={pasteRef}
          aria-expanded={pasting}
          onClick={() => setPasting((open) => !open)}>
          {pasting ? 'Type a few words instead' : 'Paste a job description'}
        </button>
        <button
          type="button"
          aria-disabled={busy || undefined}
          onClick={onLatest}>
          Her latest work
        </button>
        <button type="button" onClick={() => goToSection('contact', { reduced })}>
          How to reach her
        </button>
      </div>

      <p className="eve__who">
        Eve is my AI guide, named after my beagle. Ask, and she reorders the work below to answer you. Check anything important.{' '}
        <a
          href="https://thehelpfultipper.com/ultimate-guide-to-re-engineering-portfolios-rag-chatbot/"
          target="_blank"
          rel="noopener noreferrer">
          How she works
          <span className="visually-hidden">, opens in a new tab</span>
        </a>
      </p>

      {last && (
        <p className="eve__last">
          <button type="button" onClick={onResume}>
            Show your last question again
          </button>
          <button type="button" onClick={onForget}>
            Forget it
          </button>
        </p>
      )}

      <p className="eve__status" role="status">
        {status}
      </p>
      {/* Follows the reader down the page, but sits here in the tab order, beside the question. */}
      <div className={`eve__waiting${waiting ? ' is-on' : ''}`}>
        <p role="status">
          {waiting && (waiting.answer ? 'Eve has an answer.' : 'Eve couldn’t answer just now.')}
        </p>
        {waiting?.answer && (
          <button type="button" onClick={onSeeWaiting}>
            See it
          </button>
        )}
        {waiting && (
          <button type="button" onClick={onDismissWaiting}>
            {waiting.answer ? 'Not now' : 'OK'}
          </button>
        )}
      </div>
      {note && (
        <div className="eve__note">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{note}</ReactMarkdown>
        </div>
      )}
    </section>
  );
};

export default EveSentence;
