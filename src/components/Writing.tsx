import React from 'react';
import { graphql, useStaticQuery } from 'gatsby';
import { IPost } from '../helpers/interfaces';
import { links } from '../helpers/variables';
import { HOME_POSTS } from '../data/home';

const Writing: React.FC = () => {
  const data = useStaticQuery(graphql`
    query WritingData {
      allFile(filter: { sourceInstanceName: { eq: "data" }, name: { eq: "posts" } }) {
        nodes {
          childDataJson {
            posts {
              date
              link
              title
            }
          }
        }
      }
    }
  `);

  const posts: IPost[] = data.allFile.nodes[0]?.childDataJson?.posts ?? [];
  const picked = HOME_POSTS.map((title) => posts.find((post) => post.title === title)).filter(
    (post): post is IPost => Boolean(post),
  );

  return (
    <section className="plain" id="writing" aria-labelledby="writing-title">
      <h2 id="writing-title">Writing</h2>
      <ul className="plain__list">
        {picked.map(({ title, link, date }) => (
          <li key={link}>
            <a href={link}>{title}</a>
            <span>{date}</span>
          </li>
        ))}
      </ul>
      <a className="plain__more" href={links.blog.url}>
        Read more on The Helpful Tipper
      </a>
    </section>
  );
};

export default Writing;
