<p align="center">
  <img src="./static/site-image.png" alt="Pen drawing of Klea Merkuri beside the words: I keep building the thing that was bugging me.">
</p>

<br />

<h1 align="center">Klea Merkuri — Product Engineer Portfolio</h1>
<p align="center">
  A Gatsby site for design systems, interactive web, and applied AI — with Eve, a RAG copilot that opens matching work from the portfolio.
</p>
<p align="center">
  <a href="https://thehelpfultipper.com/kleamerkuri/" target="_blank">
    <strong>View Live Demo »</strong>
  </a>
</p>
<p align="center">
    <img src="https://img.shields.io/badge/Gatsby-5-663399?logo=gatsby&logoColor=white" alt="Gatsby">
    <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white" alt="React">
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
    <img src="https://img.shields.io/badge/Bootstrap-5.3-7952B3?logo=bootstrap&logoColor=white" alt="Bootstrap 5">
    <img src="https://img.shields.io/badge/AI-Google%20Gemini-4285F4?logo=google&logoColor=white" alt="Google Gemini">
    <img src="https://img.shields.io/github/license/thehelpfultipper/kleamerkuri" alt="License">
</p>

<br />

This is the source for my personal site. I'm a software engineer in Los Angeles at Finance of America, working where product, design, and systems meet — design-system infrastructure, polished interfaces, and the tooling behind them. Before that, at Experian, I led a headless Gatsby migration across 5,000+ blog articles (about 20% faster load times) and built interactive WebGL/Canvas work.

One pen line draws my portrait, underlines a question, sketches a mark for each project and signs off. Eve holds that pen: finish the sentence and she reorders the page for you, including the gaps.

## ✨ Key Features

- **Eve rearranges the page**: finish "Show me why Klea is right for…" or paste a job description. Her answer is dealt out to the projects it mentions (`src/helpers/eve-arrange.ts`), and gaps are listed plainly. Browser Back undoes it.
- **One line**: a single SVG path measured from the layout and drawn by scroll (`src/hooks/use-pen.ts`). No animation library.
- **Easy to scan**: each project gives its name, what it is, why it exists, the stack and every link (`src/data/home.ts`).
- **Accessible by design**: keyboard and screen-reader order, 44px targets, AA contrast in both themes, and a remembered reduce-motion setting. Nothing depends on the drawing.
- **Private contact**: the email address isn't in the page. Eve fetches it when someone asks.
- **Mobile first**: designed at 360px and enlarged from there.

## 🤖 Featured Highlight: Eve

Eve has no chat window. You finish a sentence, and the answer is the page.

Under the hood it is still a RAG assistant over structured professional content:

- **Structured Content:** Portfolio information is organized as JSON and grouped into relational chunks. AI models perform better with concise, organized input.
- **Supabase Backend:** **`pgvector`** stores embeddings for similarity search. **Edge Functions** run the serverless chat path. An **RPC (`match_portfolio_content`)** finds content relevant to the query from its vector embedding.
- **Vector Embeddings:** Content and queries become numerical embeddings so similar meanings sit close together. That enables **semantic search** instead of keyword matching. The vector dimension must **exactly match** the model output and what Supabase expects.
- **Google Gemini:** Gemini writes the response from the query plus retrieved context.
- **Server-Sent Events (SSE):** Responses **stream** to the frontend so answers appear incrementally.
- **Frontend (React/Gatsby):** the finished answer is split into blocks, matched to projects by link, and the rows reorder with the View Transitions API where it exists.

The result is **fast, accurate, and cost-effective** (free-tier friendly) without a separate CMS.

## 🛠️ Tech Stack

- [Gatsby](https://www.gatsbyjs.com/) — static React site with GraphQL data layer
- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- Sass, with [Bootstrap 5](https://getbootstrap.com/) for the reset
- [GraphQL](https://graphql.org/) — Gatsby page and component queries
- Supabase — `pgvector`, Edge Functions, RPC
- Google Gemini — generation
- Server-Sent Events (SSE) — streamed replies

## 👋 Contact

- **LinkedIn**: [linkedin.com/in/kmerkuri97](https://www.linkedin.com/in/kmerkuri97)
- **Blog**: [The Helpful Tipper](https://thehelpfultipper.com/)
