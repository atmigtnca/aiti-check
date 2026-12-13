import type { Attribution } from '../content/attribution';
import { BUILD_ATTRIBUTIONS, DATA_ATTRIBUTIONS, FONT_ATTRIBUTIONS, RUNTIME_ATTRIBUTIONS } from '../content/attribution';
import type { TrustSection, TrustSlug } from '../content/trust';
import { TRUST_DOCUMENTS } from '../content/trust';
import { neighbourDocuments, sectionAnchor, sectionLinks } from '../content/trustNavigation';
import { useDocumentTitle } from './documentTitle';
import { Link } from 'react-router-dom';

const LISTS: Readonly<Record<NonNullable<TrustSection['list']>, readonly Attribution[]>> = {
  data: DATA_ATTRIBUTIONS,
  runtime: RUNTIME_ATTRIBUTIONS,
  build: BUILD_ATTRIBUTIONS,
  font: FONT_ATTRIBUTIONS,
};

function AttributionList({ entries }: { entries: readonly Attribution[] }) {
  return (
    <ul className="attributions">
      {entries.map((entry) => (
        <li key={entry.name}>
          <span className="attribution-name">{entry.name}</span>
          <span className="muted">{entry.license}</span>
          <a href={entry.url} rel="noreferrer">
            원문
          </a>
        </li>
      ))}
    </ul>
  );
}

function jumpToSection(id: string): void {
  const heading = document.getElementById(id);
  if (heading instanceof HTMLElement) heading.focus();
}

export function TrustPage({ slug }: { slug: TrustSlug }) {
  const document = TRUST_DOCUMENTS[slug];
  const sections = sectionLinks(document);
  const neighbours = neighbourDocuments(slug);
  useDocumentTitle(document.title);

  return (
    <article className="panel panel--flat trust">
      <h2>{document.title}</h2>
      <p className="trust-lead">{document.lead}</p>
      <p className="trust-updated">고친 날짜: {document.updated}</p>
      <nav className="trust-toc" aria-label="이 문서의 목차">
        <h3>이 문서의 목차</h3>
        <ol>
          {sections.map((section) => (
            <li key={section.id}>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => jumpToSection(section.id)}>
                {section.heading}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      {document.sections.map((section, index) => {
        const id = sectionAnchor(index);
        return (
          <section className="trust-section" key={id} aria-labelledby={id}>
            <h3 id={id} tabIndex={-1}>
              {section.heading}
            </h3>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
            {section.items && (
              <ul>
                {section.items.map((item) => (
                  <li key={item.slice(0, 24)}>{item}</li>
                ))}
              </ul>
            )}
            {section.list && <AttributionList entries={LISTS[section.list]} />}
          </section>
        );
      })}
      <nav className="trust-next" aria-label="다른 안내 문서">
        {neighbours.previous && (
          <Link className="btn btn--secondary btn--sm" to={`/${neighbours.previous.slug}`}>
            이전 문서: {neighbours.previous.label}
          </Link>
        )}
        {neighbours.next && (
          <Link className="btn btn--secondary btn--sm" to={`/${neighbours.next.slug}`}>
            다음 문서: {neighbours.next.label}
          </Link>
        )}
      </nav>
    </article>
  );
}
