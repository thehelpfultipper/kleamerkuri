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
  /** Started as a list item, so it can be put back into a list. */
  list: boolean;
}

const HEADING = /^(?:#{1,6}\s+(.+?)|\*\*([^*]+?):?\*\*:?)\s*$/;
// "**Gaps:** No Kubernetes" keeps its content on the heading line.
const INLINE_SECTION = /^(?:[-*+]\s+)?\*\*(Strengths|Gaps|Relevant projects)\s*:?\*\*\s*:?\s*(\S.*)$/i;
const LIST_ITEM = /^\s*(?:[-*+]|\d+[.)])\s+/;

const toBlocks = (markdown: string): IBlock[] => {
  const blocks: IBlock[] = [];
  let section = '';
  let buffer: string[] = [];
  let list = false;

  const flush = () => {
    const text = buffer.join(' ').trim();
    if (text) blocks.push({ section, text, list });
    buffer = [];
    list = false;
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
      list = true;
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

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
// The server labels links "{Title} Demo" and "{Title} Write-up"; in a sentence the title is enough.
const LABEL_SUFFIX = /\s+(?:demo|write[\s-]?up)$/i;
// "Here is a gap analysis of Klea's experience against …:" says nothing the heading doesn't.
const PREAMBLE = /^(?:here(?:'s| is| are)|below (?:is|are))\b[^\n]*:$/i;

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Shorter link text, and "[X](a) and [X](b)" said once. */
const tidyLinks = (text: string) =>
  text
    .replace(LINK, (_match, label: string, url: string) => `[${label.replace(LABEL_SUFFIX, '')}](${url})`)
    .replace(/(\[([^\]]+)\]\([^)\s]+\))(?:,|\s+and|\s*&)\s+\[\2\]\([^)\s]+\)/g, '$1');

/** Only links, with no words of Eve's own around them. */
const isCitation = (text: string) => !/\p{L}/u.test(text.replace(LINK, ''));

/**
 * A card already links to its own project, so its note names it instead of linking again.
 */
const unlinkOwn = (text: string, project: IEveProjectMatch | undefined) => {
  if (!project) return text;
  const own = [project.links.demo, project.links.blog]
    .filter((url): url is string => Boolean(url))
    .map(normalizeUrl);
  const named = new Set<string>();
  const unlinked = text.replace(LINK, (match, label: string, url: string) => {
    if (!own.includes(normalizeUrl(url))) return match;
    named.add(label);
    return label;
  });
  return Array.from(named).reduce(
    (result, label) =>
      result.replace(new RegExp(`(${escapeRegExp(label)})(?:,|\\s+and|\\s*&)\\s+\\1`, 'g'), '$1'),
    unlinked,
  );
};

/** Paragraphs apart, list items together, so a list Eve wrote still reads as one. */
const joinBlocks = (blocks: { text: string; list: boolean }[]) =>
  blocks.reduce((markdown, { text, list }, index) => {
    const item = list ? `- ${text}` : text;
    if (!index) return item;
    return `${markdown}${list && blocks[index - 1].list ? '\n' : '\n\n'}${item}`;
  }, '');

/**
 * Turns one finished answer into an edited page: each paragraph or list item goes to the
 * first project it links to, gaps stay together, and everything else is the lead.
 */
export const arrangePage = (answer: string, projects: IEveProjectMatch[]): IArrangedPage => {
  const lead: { text: string; list: boolean }[] = [];
  const gaps: string[] = [];
  const notes = new Map<string, string[]>();
  const byTitle = new Map(projects.map((project) => [project.title, project]));

  toBlocks(answer).forEach(({ section, text, list }) => {
    if (/^gaps?\b/.test(section)) {
      gaps.push(tidyLinks(text));
      return;
    }

    const titles = findProjects(text, projects);
    titles.forEach((title) => {
      if (!notes.has(title)) notes.set(title, []);
    });
    const [owner] = titles;

    // A bare link, like an item under "Relevant projects": move the project, say nothing.
    if (isCitation(text)) return;

    if (!owner) {
      if (!lead.length && !list && PREAMBLE.test(text)) return;
      lead.push({ text: tidyLinks(text), list });
      return;
    }

    notes.set(owner, [...(notes.get(owner) ?? []), unlinkOwn(tidyLinks(text), byTitle.get(owner))]);
  });

  return {
    lead: joinBlocks(lead),
    gaps,
    matches: Array.from(notes, ([title, text]) => ({ title, note: text.join('\n\n') })),
    rest: projects.map(({ title }) => title).filter((title) => !notes.has(title)),
  };
};
