import { Link } from 'react-router-dom';
import { TRUST_LINKS } from '../content/trust';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>검사는 브라우저에서 돌고, 저장을 누른 기록만 서버에 남습니다.</p>
      <nav aria-label="서비스 안내">
        {TRUST_LINKS.map((link) => (
          <Link key={link.slug} to={`/${link.slug}`}>
            {link.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
