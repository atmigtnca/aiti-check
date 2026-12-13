import { Link } from 'react-router-dom';
import { useDocumentTitle } from './documentTitle';

export function NotFoundPage() {
  useDocumentTitle('주소를 찾을 수 없습니다');
  return (
    <section className="panel panel--flat">
      <h2>주소를 찾을 수 없습니다</h2>
      <p className="muted">주소가 바뀌었거나 지운 화면일 수 있습니다. 아래에서 이어 가세요.</p>
      <div className="row">
        <Link className="btn btn--primary" to="/">
          글 검사
        </Link>
        <Link className="btn btn--secondary" to="/rules">
          검사 규칙
        </Link>
        <Link className="btn btn--secondary" to="/me">
          내 기록
        </Link>
      </div>
    </section>
  );
}
