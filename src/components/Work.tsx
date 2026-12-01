import React from 'react';
import { withPrefix } from 'gatsby';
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
  const linkFor = (title: string) => {
    const project = byTitle.get(title);
    return project?.links.demo || project?.links.blog || '';
  };

  const renderKlea = (item: IHomeProject, eveNote = '') => {
    const id = anchor(item.name);
    return (
      <article
        className={`project${item.screen ? ' project--screen' : ''}`}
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
        {item.screen && (
          <img
            className="project__screen"
            src={withPrefix(item.screen.src)}
            alt={item.screen.alt}
            width={1280}
            height={720}
            loading="lazy"
          />
        )}
      </article>
    );
  };

  const renderOther = (project: IEveProjectMatch, eveNote: string) => {
    const name = shortTitle(project.title);
    const id = anchor(name);
    const href = linkFor(project.title);
    return (
      <article
        className="project"
        key={project.title}
        id={id}
        tabIndex={-1}
        aria-labelledby={`${id}-name`}>
        <Mark name="knot" />
        <div className="project__text">
          <h3 id={`${id}-name`}>{name}</h3>
          <p>{project.description}</p>
          {eveNote && (
            <div className="project__eve">
              <span className="visually-hidden">Eve says: </span>
              <ReactMarkdown components={inlineMarkdown}>{eveNote}</ReactMarkdown>
            </div>
          )}
          {href && (
            <a className="project__more" href={href} target="_blank" rel="noopener noreferrer">
              See {name}
              <NewTab />
            </a>
          )}
        </div>
      </article>
    );
  };

  const matched = new Set(view?.page.matches.map(({ title }) => title));
  const rest = view ? HOME_PROJECTS.filter(({ key }) => !matched.has(key)) : [];
  const shown = view
    ? view.page.matches.map(({ title }) => home.get(title)?.name ?? shortTitle(title))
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
        ? view.page.matches.map(({ title, note }) => {
            const item = home.get(title);
            const project = byTitle.get(title);
            if (item) return renderKlea(item, note);
            return project ? renderOther(project, note) : null;
          })
        : HOME_PROJECTS.map((item) => renderKlea(item))}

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
