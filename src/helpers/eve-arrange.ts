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
const LINK_SOURCE = String.raw`\[[^\]]+\]\([^)\s]+\)`;
// "**[Eve Demo](…)** and [Eve Write-up](…): " — the project a list item is about, said up front.
const LEADING_LINKS = new RegExp(
  String.raw`^(?:\*\*)?${LINK_SOURCE}(?:\*\*)?(?:\s*(?:,|and|&)\s*(?:\*\*)?${LINK_SOURCE}(?:\*\*)?)*(?:\*\*)?\s*(?:[:,—–]|\s-)?(?:\*\*)?\s*`,
);
// "Here is a gap analysis of Klea's experience against …:" says nothing the heading doesn't.
const PREAMBLE = /^(?:here(?:'s| is| are)|below (?:is|are))\b[^\n]*:$/i;
// "You can explore the app via the [VersoID Demo]…": the card already has these links.
const DIRECTIONS = /^(?:you can|feel free to|check out|explore|learn more|read more|see)\b/i;
// Eve tends to sign off with Klea's email. The Contact section already offers it.
const SIGN_OFF = /\b(?:reach|contact|get in touch)\b[^\n]*[\w.+-]+@[\w-]+\.[\w.]+/i;
// The last sentence of a paragraph, when it only introduces a list: "Some of her projects include:".
const INTRO = /(?:^|(?<=[.!?]\s+))[^.!?]*:$/;

/** "HOA Connect | Full-Stack Dashboard & Local AI Write-up" → "HOA Connect write-up". */
const cleanLabel = (label: string) => {
  const kind = label.match(/\s+(demo|write[\s-]?up)$/i);
  const title = label.slice(0, kind?.index ?? label.length).split(/\s[|–]\s/)[0].trim();
  return kind ? `${title} ${kind[1].toLowerCase().replace(/write[\s-]?up/, 'write-up')}` : title;
};

/** Short link text, and "[X write-up](a) and [X demo](b)" as "[X write-up](a) and [demo](b)". */
const tidyLinks = (text: string) =>
  text
    .replace(LINK, (_match, label: string, url: string) => `[${cleanLabel(label)}](${url})`)
    .replace(
      /(\[(.+?) (?:demo|write-up)\]\([^)\s]+\)(?:\*\*)?\s*(?:,|and|&|or)\s*(?:\*\*)?)\[\2 (demo|write-up)\]/g,
      '$1[$3]',
    );

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Only links, with no words of Eve's own around them. */
const isCitation = (text: string) => !/\p{L}/u.test(text.replace(LINK, '').replace(/\*\*/g, ''));

/** Paragraphs apart, list items together, so a list Eve wrote still reads as one. */
const joinBlocks = (blocks: { text: string; list: boolean }[]) =>
  blocks.reduce((markdown, { text, list }, index) => {
    const item = list ? `- ${text}` : text;
    if (!index) return item;
    return `${markdown}${list && blocks[index - 1].list ? '\n' : '\n\n'}${item}`;
  }, '');

/**
 * Turns one finished answer into an edited page. A paragraph or list item that starts with a
 * project's link is about that project, so it becomes the note on its card. Everything else
 * stays together as the answer, gaps included, and every project it mentions moves to the front.
 */
export const arrangePage = (answer: string, projects: IEveProjectMatch[]): IArrangedPage => {
  let lead: { text: string; list: boolean }[] = [];
  const gaps: string[] = [];
  const notes = new Map<string, string[]>();
  const projectAt = (url: string) =>
    projects.find(({ links }) =>
      [links.demo, links.blog].some((link) => link && normalizeUrl(link) === normalizeUrl(url)),
    );

  toBlocks(answer).forEach(({ section, text, list }) => {
    const titles = findProjects(text, projects);
    titles.forEach((title) => {
      if (!notes.has(title)) notes.set(title, []);
    });

    if (/^gaps?\b/.test(section)) {
      gaps.push(tidyLinks(text));
      return;
    }

    // A bare link, like an item under "Relevant projects": move the project, say nothing.
    if (isCitation(text)) return;

    const leading = text.match(/^(?:\*\*)?\[[^\]]+\]\(([^)\s]+)\)/);
    const subject = leading ? projectAt(leading[1]) : undefined;
    if (subject) {
      const rest = text.replace(LEADING_LINKS, '').trim();
      if (rest) notes.get(subject.title)?.push(capitalize(tidyLinks(rest)));
      return;
    }

    if (titles.length && DIRECTIONS.test(text)) return;
    if (!lead.length && !list && PREAMBLE.test(text)) return;
    lead.push({ text: tidyLinks(text), list });
  });

  const said = lead.length > 1 || Array.from(notes.values()).some((note) => note.length);
  if (said) lead = lead.filter(({ text, list }) => list || !SIGN_OFF.test(text));

  // An introduction whose list went to the cards has nothing left to introduce.
  lead = lead
    .map((block, index) => {
      if (block.list || !INTRO.test(block.text) || lead[index + 1]?.list) return block;
      return { ...block, text: block.text.replace(INTRO, '').trim() };
    })
    .filter(({ text }) => text);

  return {
    lead: joinBlocks(lead),
    gaps,
    matches: Array.from(notes, ([title, text]) => ({ title, note: text.join('\n\n') })),
    rest: projects.map(({ title }) => title).filter((title) => !notes.has(title)),
  };
};
