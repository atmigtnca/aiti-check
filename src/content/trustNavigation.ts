import { TRUST_LINKS, type TrustDocument, type TrustSlug } from './trust';

export interface TrustSectionLink {
  readonly id: string;
  readonly heading: string;
}

export interface TrustNeighbour {
  readonly slug: TrustSlug;
  readonly label: string;
}

export interface TrustNeighbours {
  readonly previous: TrustNeighbour | null;
  readonly next: TrustNeighbour | null;
}

export function sectionAnchor(index: number): string {
  const place = Number.isFinite(index) ? Math.max(0, Math.trunc(index)) : 0;
  return `trust-section-${place + 1}`;
}

export function sectionLinks(document: TrustDocument): readonly TrustSectionLink[] {
  if (typeof document !== 'object' || document === null || !Array.isArray(document.sections)) return [];
  return document.sections.map((section, index) => ({
    id: sectionAnchor(index),
    heading: typeof section?.heading === 'string' ? section.heading : '',
  }));
}

export function neighbourDocuments(slug: TrustSlug): TrustNeighbours {
  const index = TRUST_LINKS.findIndex((link) => link.slug === slug);
  const previous = index > 0 ? TRUST_LINKS[index - 1] : null;
  const next = index >= 0 && index < TRUST_LINKS.length - 1 ? TRUST_LINKS[index + 1] : null;
  return {
    previous: previous ? { slug: previous.slug, label: previous.label } : null,
    next: next ? { slug: next.slug, label: next.label } : null,
  };
}
