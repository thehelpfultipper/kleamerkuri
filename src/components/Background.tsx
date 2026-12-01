import React from 'react';
import { graphql, useStaticQuery } from 'gatsby';
import { IResume } from '../helpers/interfaces';
import { BACKGROUND_INTRO, BACKGROUND_JOBS } from '../data/home';

const Background: React.FC = () => {
  const data = useStaticQuery(graphql`
    query BackgroundData {
      allFile(filter: { sourceInstanceName: { eq: "data" }, name: { eq: "resume" } }) {
        nodes {
          childDataJson {
            resume {
              experience {
                company
                title
                dates
              }
            }
          }
        }
      }
    }
  `);

  const resume: IResume | undefined = data.allFile.nodes[0]?.childDataJson?.resume;
  const jobAt = (company: string) => resume?.experience.find((job) => job.company === company);

  return (
    <section className="plain" id="background" aria-labelledby="background-title">
      <h2 id="background-title">Background</h2>
      <p>{BACKGROUND_INTRO}</p>
      {BACKGROUND_JOBS.map(({ company, text, link }) => (
        <React.Fragment key={company}>
          <h3>{company}</h3>
          <p className="plain__meta">
            {[jobAt(company)?.title, jobAt(company)?.dates].filter(Boolean).join(', ')}
          </p>
          <p>{text}</p>
          {link && (
            <a className="plain__more" href={link.url} target="_blank" rel="noopener noreferrer">
              {link.label}
              <span className="visually-hidden">, opens in a new tab</span>
            </a>
          )}
        </React.Fragment>
      ))}
    </section>
  );
};

export default Background;
