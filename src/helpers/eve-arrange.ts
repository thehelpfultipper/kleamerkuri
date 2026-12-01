import { IEveProjectMatch, extractMarkdownLinks, normalizeUrl } from './eve-discovery';

export interface IArrangedMatch {
  title: string;
  /** Eve's reason for showing this project, as markdown. Empty when she only linked to it. */
  note: string;
}

export interface IArrangedPage {
  lead: string;
  gaps: string[];
  matches: IArrangedMatch[];
  rest: string[];
}

interface IBlock {
  section: string;
  text: string;
}

const HEADING = /^(?:#{1,6}\s+(.+?)|\*\*([^*]+?):?\*\*:?)\s*$/;
// "**Gaps:** No Kubernetes" keeps its content on the heading line.
const INLINE_SECTION = /^(?:[-*+]\s+)?\*\*(Strengths|Gaps|Relevant projects)\s*:?\*\*\s*:?\s*(\S.*)$/i;
const LIST_ITEM = /^\s*(?:[-*+]|\d+[.)])\s+/;

const toBlocks = (markdown: string): IBlock[] => {
  const blocks: IBlock[] = [];
  let section = '';
  let buffer: string[] = [];

  const flush = () => {
    const text = buffer.join(' ').trim();
    if (text) blocks.push({ section, text });
    buffer = [];
  };

  markdown.split('\n').forEach((line) => {
    const inline = line.trim().match(INLINE_SECTION);
    if (inline) {
      flush();
      section = inline[1].toLowerCase();
      buffer.push(inline[2]);
      return;
    }

    const heading = line.trim().match(HEADING);
    if (heading) {
      flush();
      section = (heading[1] ?? heading[2]).replace(/[*:]/g, '').trim().toLowerCase();
      return;
    }

    if (!line.trim()) {
      flush();
      return;
    }

    if (LIST_ITEM.test(line)) {
      flush();
    } else if (!buffer.length && blocks[blocks.length - 1]?.section === section) {
      // A plain paragraph after a section's content is a closing remark, not part of it.
      section = '';
    }
    buffer.push(line.replace(LIST_ITEM, '').trim());
  });

  flush();
  return blocks;
};

const findProjects = (text: string, projects: IEveProjectMatch[]) => {
  const titles: string[] = [];
  extractMarkdownLinks(text).forEach(({ url }) => {
    const key = normalizeUrl(url);
    const project = projects.find(({ links }) =>
      [links.demo, links.blog].some((link) => link && normalizeUrl(link) === key),
    );
    if (project && !titles.includes(project.title)) titles.push(project.title);
  });
  return titles;
};

/**
 * Turns one finished answer into an edited page: each paragraph or list item goes to the
 * first project it links to, gaps stay together, and everything else is the lead.
 */
export const arrangePage = (answer: string, projects: IEveProjectMatch[]): IArrangedPage => {
  const lead: string[] = [];
  const gaps: string[] = [];
  const notes = new Map<string, string[]>();

  toBlocks(answer).forEach(({ section, text }) => {
    if (/^gaps?\b/.test(section)) {
      gaps.push(text);
      return;
    }

    const [owner, ...others] = findProjects(text, projects);
    if (!owner) {
      lead.push(text);
      return;
    }

    notes.set(owner, [...(notes.get(owner) ?? []), text]);
    others.forEach((title) => {
      if (!notes.has(title)) notes.set(title, []);
    });
  });

  return {
    lead: lead.join('\n\n'),
    gaps,
    matches: Array.from(notes, ([title, text]) => ({ title, note: text.join('\n\n') })),
    rest: projects.map(({ title }) => title).filter((title) => !notes.has(title)),
  };
};
