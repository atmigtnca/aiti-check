import type { Attribution } from '../content/attribution';
import { BUILD_ATTRIBUTIONS, DATA_ATTRIBUTIONS, RUNTIME_ATTRIBUTIONS } from '../content/attribution';
import type { TrustSection, TrustSlug } from '../content/trust';
import { TRUST_DOCUMENTS } from '../content/trust';
import { useDocumentTitle } from './documentTitle';

const LISTS: Readonly<Record<NonNullable<TrustSection['list']>, readonly Attribution[]>> = {
  data: DATA_ATTRIBUTIONS,
  runtime: RUNTIME_ATTRIBUTIONS,
  build: BUILD_ATTRIBUTIONS,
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

export function TrustPage({ slug }: { slug: TrustSlug }) {
  const document = TRUST_DOCUMENTS[slug];
  useDocumentTitle(document.title);

  return (
    <article className="trust">
      <h2>{document.title}</h2>
      <p className="trust-lead">{document.lead}</p>
      <p className="trust-updated">고친 날짜: {document.updated}</p>
      {document.sections.map((section) => (
        <section className="trust-section" key={section.heading}>
          <h3>{section.heading}</h3>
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
      ))}
    </article>
  );
}
