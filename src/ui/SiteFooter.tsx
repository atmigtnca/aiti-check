import { Link } from 'react-router-dom';
import { TRUST_LINKS } from '../content/trust';
import { APP_VERSION } from '../version';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <nav aria-label="서비스 안내">
        {TRUST_LINKS.map((link) => (
          <Link key={link.slug} to={`/${link.slug}`}>
            {link.label}
          </Link>
        ))}
      </nav>
      <p className="site-version">v{APP_VERSION}</p>
    </footer>
  );
}
