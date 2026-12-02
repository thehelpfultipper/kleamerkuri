import { MarkName } from '../components/line/marks';

export interface IHomeProject {
  /** Must match the title in projects.json, so Eve's answers find it. */
  key: string;
  name: string;
  mark: MarkName;
  what: string;
  /** What was bugging me. The words come from the blog, or the project's README. */
  bug: string;
  did: string[];
  stack: string[];
  links: { label: string; url: string }[];
  screen?: { src: string; alt: string };
}

const BLOG = 'https://thehelpfultipper.com';
const GITHUB = 'https://github.com/thehelpfultipper';

export const HOME_PROJECTS: IHomeProject[] = [
  {
    key: 'HOA Connect | Full-Stack Dashboard & Local AI',
    name: 'HOA Connect',
    mark: 'house',
    what: 'A shared dashboard for my four-unit HOA, so every owner can see what the building pays for.',
    bug: 'What even was that $200 charge last month?',
    did: [
      'I built the ledger owners log into, a pipeline that reads scanned invoice bundles, and a local assistant for my own questions. A comparison view I added later surfaced two straight months of doubled water and power charges.',
      'AI proposes, I publish. Nothing reaches the books until I approve it, and no third-party model sees the documents.',
    ],
    stack: ['React', 'TypeScript', 'Supabase', 'Python', 'Docker', 'Ollama'],
    links: [{ label: 'Read how I built it', url: `${BLOG}/why-i-built-my-hoa-its-own-private-free-ai/` }],
  },
  {
    key: 'wp-agent – WordPress MCP Server',
    name: 'wp-agent',
    mark: 'pages',
    what: 'A local MCP server that lets AI assistants check a WordPress site instead of guessing about it.',
    bug: 'I never knew which agent I was getting until the diff appeared.',
    did: [
      'It indexes a site’s content, templates and files, so an assistant can ask where a component is used before building another one. Hand it a Figma frame or a screenshot and it maps the design to the theme’s own tokens and the components the site already has. Changes go in as small patches I can review, and production dumps sync down only after a backup.',
      'I built it for the work I do across several sites. The teams managing them use it now, including marketing and operations staff who don’t code.',
    ],
    stack: ['TypeScript', 'Node.js', 'MCP', 'SQLite', 'WP-CLI'],
    links: [
      { label: 'See the code', url: `${GITHUB}/wp-agent-mcp` },
      { label: 'Read why I built it', url: `${BLOG}/when-to-replace-context-files-with-mcp/` },
    ],
  },
  {
    key: 'VersoID – Digital Identity Platform',
    name: 'VersoID',
    mark: 'qr',
    what: 'A digital business card app for iOS and Android. Keep several cards, show the one that fits the room.',
    bug: '“Oh, what do you build?” And then I’m scrambling.',
    did: [
      'I designed, built and shipped it solo, having never written a line of Dart.',
      'Then I saw paper cards left on the floor at a friend’s wedding and rebuilt it around that one moment: hold up a QR code, swipe to flip to another card, and the other person saves your contact.',
      'It had about fourteen accounts, so I judged the redesign by what it fixed, not by numbers. My first pass was polish that touched none of the real problems, so I reverted it. I also took out an invented usage chart that had shipped behind a paywall blur.',
    ],
    stack: ['Flutter', 'Dart', 'Supabase', 'Firebase', 'Stripe'],
    links: [
      { label: 'Get it on the App Store', url: 'https://apps.apple.com/us/app/versoid/id6766599872' },
      { label: 'See VersoID', url: `${BLOG}/versoid/` },
      { label: 'Read how it got built', url: `${BLOG}/solo-no-team-this-is-how-versoid-actually-got-built/` },
      { label: 'Read why I redesigned it', url: `${BLOG}/is-an-app-redesign-worth-it-with-few-users/` },
    ],
  },
  {
    key: 'The First 300ms – Interactive Payment Story',
    name: 'The First 300ms',
    mark: 'spring',
    what: 'An interactive story about what happens after you tap Pay. A personal concept piece, not Stripe’s work.',
    bug: 'Payments are a sequence of decisions. Most interfaces hide them behind a spinner.',
    did: [
      'Scroll is the clock, so every step of the payment follows it. The drawing runs on Canvas outside React, stops when it’s off screen, and respects reduced motion.',
    ],
    stack: ['React', 'TypeScript', 'Canvas', 'GSAP', 'Framer Motion'],
    links: [
      { label: 'Scroll through it', url: 'https://thehelpfultipper.github.io/stripe-first-300/' },
      { label: 'See the code', url: `${GITHUB}/stripe-first-300` },
    ],
    screen: {
      src: '/images/stripe-first-300.png',
      alt: 'The First 300ms, opening screen: a payment card on a line to the merchant, beside the words One tap. A sequence of decisions.',
    },
  },
];

/** Titles in projects.json or products.json; links are looked up there. */
export const SMALLER_ITCHES = [
  {
    key: 'Mandarin Rescue',
    name: 'Mandarin Rescue',
    line: 'A puzzle game where you read Mandarin to draw a beagle’s way home.',
  },
  {
    key: 'Prompt Optimizer',
    name: 'Prompt Optimizer',
    line: 'A Chrome extension that turns a rough prompt into a clear one.',
  },
  {
    key: 'Job Atlas',
    name: 'Job Atlas',
    line: 'Flags a job’s dealbreakers before you apply, not ten minutes in.',
  },
  {
    key: 'gac – AI Git Copilot',
    name: 'gac',
    line: 'Writes the commit message you were going to call “update stuff”. Runs on a local model, or none at all.',
  },
  {
    key: 'SEO & Accessibility Helper',
    name: 'SEO & Accessibility Helper',
    line: 'Puts a page’s SEO, accessibility and speed in one panel a whole team can read.',
  },
];

export const HOME_POSTS = [
  'Can AI Make a Polished Animation From One Prompt?',
  'What Is an AI Harness? You’re Probably Already Using One',
  'Lessons Learned From Shipping An App For The First Time',
];

export const BACKGROUND_INTRO =
  'I studied economics at UCLA and graduated summa cum laude. Then I got more interested in how systems behave, where they break, and how to make them better to use.';

/** Titles and dates come from resume.json. */
export const BACKGROUND_JOBS: { company: string; text: string; link?: { label: string; url: string } }[] = [
  {
    company: 'Finance of America',
    text: 'I own frontend experiences across more than five web properties, and the reusable patterns and design system behind them. I turn Figma designs into lead-capture flows that have helped grow submissions about 5% a month, and I build the internal tooling, MCP workflows and Playwright pipelines that get releases out.',
  },
  {
    company: 'Experian',
    text: 'I led a 5,000-article public site to headless React, Gatsby and GraphQL, with load times down about 20%. I also built interactive WebGL and Canvas pieces, and automated content work so it took a tenth of the manual effort.',
    link: { label: 'Visit the Experian site', url: 'https://www.experian.com/blogs/ask-experian/' },
  },
];
