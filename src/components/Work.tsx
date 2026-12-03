import React from 'react';
import ReactMarkdown from 'react-markdown';
import Mark from './line/Mark';
import { IEveView } from './Home';
import { IEveProjectMatch } from '../helpers/eve-discovery';
import { HOME_PROJECTS, IHomeProject, SMALLER_ITCHES } from '../data/home';

interface WorkProps {
  view: IEveView | null;
  projects: IEveProjectMatch[];
  busy: boolean;
  onRestore: () => void;
}

const anchor = (name: string) => `work-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

const shortTitle = (title: string) => title.split(/\s[–|]\s/)[0];

const NewTab: React.FC<{ about?: string }> = ({ about }) => (
  <span className="visually-hidden">{about ? ` about ${about}` : ''}, opens in a new tab</span>
);

const inlineMarkdown = {
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <NewTab />
    </a>
  ),
};

const Work: React.FC<WorkProps> = ({ view, projects, busy, onRestore }) => {
  const byTitle = new Map(projects.map((project) => [project.title, project]));
  const home = new Map(HOME_PROJECTS.map((project) => [project.key, project]));

  const renderKlea = (item: IHomeProject, eveNote = '') => {
    const id = anchor(item.name);
    return (
      <article
        className="project"
        key={item.key}
        id={id}
        tabIndex={-1}
        aria-labelledby={`${id}-name`}>
        <Mark name={item.mark} />
        <div className="project__text">
          <h3 id={`${id}-name`}>{item.name}</h3>
          <p className="project__what">{item.what}</p>
          <p className="project__bug">{item.bug}</p>
          {eveNote && (
            <div className="project__eve">
              <span className="visually-hidden">Eve says: </span>
              <ReactMarkdown components={inlineMarkdown}>{eveNote}</ReactMarkdown>
            </div>
          )}
          {item.did.map((text) => (
            <p key={text}>{text}</p>
          ))}
          <p className="project__stack">
            <span className="visually-hidden">Built with </span>
            {item.stack.join(', ')}
          </p>
          <ul className="project__links">
            {item.links.map(({ label, url }) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noopener noreferrer">
                  {label}
                  <NewTab about={item.name} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </article>
    );
  };

  /**
   * Work outside the curated set gets a line, not a card. Its drawing would only be a stand-in,
   * and the cards stay for the work Klea chose to show.
   */
  const renderAlso = (project: IEveProjectMatch, eveNote: string) => {
    const itch = SMALLER_ITCHES.find(({ key }) => key === project.title);
    const name = itch?.name ?? shortTitle(project.title);
    const { demo, blog } = project.links;
    return (
      <li key={project.title} id={anchor(name)}>
        <a className="work__name" href={demo || blog || ''} target="_blank" rel="noopener noreferrer">
          {name}
          <NewTab />
        </a>
        {demo && blog && (
          <a href={blog} target="_blank" rel="noopener noreferrer">
            Read how
            <NewTab about={name} />
          </a>
        )}
        {eveNote ? (
          <div className="work__eve">
            <span className="visually-hidden">Eve says: </span>
            <ReactMarkdown components={inlineMarkdown}>{eveNote}</ReactMarkdown>
          </div>
        ) : (
          <p>{itch?.line ?? project.description}</p>
        )}
      </li>
    );
  };

  const matches = view?.page.matches.filter(({ title }) => home.has(title) || byTitle.has(title)) ?? [];
  const featured = matches.filter(({ title }) => home.has(title));
  const also = matches.filter(({ title }) => !home.has(title));
  const matched = new Set(matches.map(({ title }) => title));
  const rest = view ? HOME_PROJECTS.filter(({ key }) => !matched.has(key)) : [];
  const shown = view
    ? [...featured, ...also].map(
        ({ title }) =>
          home.get(title)?.name ?? SMALLER_ITCHES.find(({ key }) => key === title)?.name ?? shortTitle(title),
      )
    : HOME_PROJECTS.map(({ name }) => name);

  return (
    <section className="work" id="work" aria-labelledby="work-title" aria-busy={busy || undefined}>
      <h2 id="work-title">{view ? view.heading : 'Work'}</h2>

      {view && (
        <div className="work__answer">
          {view.page.lead && (
            <ReactMarkdown components={inlineMarkdown}>{view.page.lead}</ReactMarkdown>
          )}
          {view.page.gaps.length > 0 && (
            <>
              <h3>What you won’t find</h3>
              <ul>
                {view.page.gaps.map((gap) => (
                  <li key={gap}>
                    <ReactMarkdown components={inlineMarkdown}>{gap}</ReactMarkdown>
                  </li>
                ))}
              </ul>
            </>
          )}
          <button type="button" className="work__back" onClick={onRestore}>
            Back to Klea’s order
          </button>
        </div>
      )}

      <ul className="work__index" aria-label="Jump to a project">
        {shown.map((name) => (
          <li key={name}>
            <a href={`#${anchor(name)}`}>{name}</a>
          </li>
        ))}
      </ul>

      {view
        ? featured.map(({ title, note }) => {
            const item = home.get(title);
            return item ? renderKlea(item, note) : null;
          })
        : HOME_PROJECTS.map((item) => renderKlea(item))}

      {also.length > 0 && (
        <div className="work__list">
          <h3>{featured.length ? 'Also in Eve’s answer' : 'From Eve’s answer'}</h3>
          <ul>
            {also.map(({ title, note }) => {
              const project = byTitle.get(title);
              return project ? renderAlso(project, note) : null;
            })}
          </ul>
        </div>
      )}

      {rest.length > 0 && (
        <div className="work__list">
          <h3>Everything else</h3>
          <ul>
            {rest.map((item) => (
              <li key={item.key} id={anchor(item.name)}>
                <a href={item.links[0].url} target="_blank" rel="noopener noreferrer">
                  {item.name}
                  <NewTab />
                </a>
                <p>{item.what}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="work__list">
        <h3>Smaller itches</h3>
        <ul>
          {SMALLER_ITCHES.filter(({ key }) => !matched.has(key)).map(({ key, name, line }) => {
            const { demo, blog } = byTitle.get(key)?.links ?? {};
            return (
              <li key={key}>
                <a className="work__name" href={demo || blog || ''} target="_blank" rel="noopener noreferrer">
                  {name}
                  <NewTab />
                </a>
                {demo && blog && (
                  <a href={blog} target="_blank" rel="noopener noreferrer">
                    Read how
                    <NewTab about={name} />
                  </a>
                )}
                <p>{line}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
};

export default Work;
