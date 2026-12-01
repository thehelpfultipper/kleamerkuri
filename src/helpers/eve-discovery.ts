import { IEveAction } from './interfaces';
import { IChatMessage } from '../hooks/use-chatbot';

export interface IEveProjectMatch {
  title: string;
  impact?: string | null;
  image?: string | null;
  description?: string | null;
  meta: {
    category: string[];
    date?: string | null;
    stack?: string[] | null;
  };
  links: {
    demo?: string | null;
    blog?: string | null;
  };
}

export interface IEveExchange {
  question: string;
  answer: string;
  actions: IEveAction[];
}

export const normalizeUrl = (url: string) => url.replace(/\/+$/, '').toLowerCase();

export const classifyLink = (label: string, url: string): IEveAction['type'] => {
  const haystack = `${label} ${url}`.toLowerCase();
  if (url.startsWith('mailto:') || haystack.includes('linkedin') || haystack.includes('contact')) {
    return 'contact';
  }
  if (haystack.includes('resume') || haystack.includes('/cv')) return 'resume';
  if (haystack.includes('write-up') || haystack.includes('writeup') || haystack.includes('blog')) {
    return 'blog';
  }
  if (haystack.includes('demo')) return 'demo';
  return 'external';
};

export const extractMarkdownLinks = (markdown: string): IEveAction[] => {
  const actions: IEveAction[] = [];
  const seen = new Set<string>();
  const linkPattern = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/gi;
  let match = linkPattern.exec(markdown);

  while (match) {
    const label = match[1].trim();
    const url = match[2].trim();
    const key = normalizeUrl(url);
    if (label && url && !seen.has(key)) {
      seen.add(key);
      actions.push({ label, url, type: classifyLink(label, url) });
    }
    match = linkPattern.exec(markdown);
  }

  return actions;
};

export const getExchanges = (messages: IChatMessage[]): IEveExchange[] => {
  const exchanges: IEveExchange[] = [];
  let current: IEveExchange | null = null;

  messages.forEach((msg) => {
    if (msg.role === 'user') {
      if (current) exchanges.push(current);
      current = { question: msg.content, answer: '', actions: [] };
      return;
    }

    if (current && msg.role === 'assistant') {
      current.answer = msg.content;
      current.actions = msg.actions ?? [];
    }
  });

  if (current) exchanges.push(current);
  return exchanges;
};
