import React, { useRef, useState } from 'react';
import Mark from './line/Mark';
import { useChatbotContext } from '../contexts/ChatbotContext';
import { EMAIL_PATTERN } from '../hooks/use-chatbot';
import { promptById } from '../helpers/eve-ask';
import { links } from '../helpers/variables';

type State = 'idle' | 'asking' | 'copied' | 'failed' | 'busy' | 'ready';

/** The address isn't anywhere in this site's code. Eve fetches it when someone asks. */
const Contact: React.FC = () => {
  const { sendMessage } = useChatbotContext();
  const [state, setState] = useState<State>('idle');
  const [email, setEmail] = useState('');
  const addressRef = useRef<HTMLAnchorElement>(null);

  const ask = async () => {
    if (state === 'asking') return;
    const askedFrom = document.activeElement;
    setState('asking');
    const reply = await sendMessage(promptById('contact'));
    if (!reply) {
      setState('busy');
      return;
    }
    const found = !reply.failed ? reply.text.match(EMAIL_PATTERN)?.[0] : '';
    if (!found) {
      setState('failed');
      return;
    }
    setEmail(found);
    setState('ready');
    // The button they pressed is gone. If they've moved on since, leave them where they are.
    const stayed = document.activeElement === askedFrom || document.activeElement === document.body;
    if (stayed) window.requestAnimationFrame(() => addressRef.current?.focus({ preventScroll: true }));
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setState('copied');
    } catch {
      setState('idle');
    }
  };

  const message = {
    idle: '',
    asking: 'Asking Eve.',
    busy: 'Eve is still on another question. Ask again when she’s done.',
    ready: 'Eve found the address.',
    copied: 'Address copied.',
    failed: 'Eve couldn’t fetch the address just now. LinkedIn reaches me too.',
  }[state];

  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <Mark name="sign" className="pen-mark--sign" />
      <div className="contact__text">
        <h2 id="contact-title">Contact</h2>
        {email ? (
          <p className="contact__address">
            <a ref={addressRef} href={`mailto:${email}`}>
              {email}
            </a>
            <button type="button" onClick={copy}>
              Copy address
            </button>
          </p>
        ) : (
          <>
            <p>Eve has my email. Ask her.</p>
            <button
              type="button"
              className="contact__ask"
              aria-disabled={state === 'asking' || undefined}
              onClick={ask}>
              Ask Eve for the address
            </button>
          </>
        )}
        <p role="status" className="contact__status">
          {message}
        </p>
        <ul className="contact__links">
          <li>
            <a href={links.linkedin.url}>LinkedIn</a>
          </li>
          <li>
            <a href={links.github.url}>GitHub</a>
          </li>
        </ul>
      </div>
    </section>
  );
};

export default Contact;
