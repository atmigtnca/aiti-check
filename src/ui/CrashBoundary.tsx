import { Component, type ReactNode } from 'react';
import { clearDraftAndRestart } from './crashRecovery';

interface CrashBoundaryProps {
  children: ReactNode;
}

interface CrashBoundaryState {
  failed: boolean;
}

export class CrashBoundary extends Component<CrashBoundaryProps, CrashBoundaryState> {
  state: CrashBoundaryState = { failed: false };

  static getDerivedStateFromError(): CrashBoundaryState {
    return { failed: true };
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="panel crash-card" role="alert" data-testid="crash-card">
        <h2>화면을 그리지 못했습니다</h2>
        <p className="muted">
          잠시 뒤 다시 불러오면 대부분 이어서 쓸 수 있습니다. 저장한 기록과 쓰던 글은 그대로 있습니다.
        </p>
        <p className="muted">
          다시 불러와도 같은 화면에서 멈추면, 이 브라우저에 남은 초안을 지우고 처음 화면으로 돌아가세요. 저장한 기록은 지우지
          않습니다.
        </p>
        <div className="row">
          <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
            다시 불러오기
          </button>
          <a className="btn btn--secondary" href="/">
            글 검사로 돌아가기
          </a>
          <button type="button" className="btn btn--secondary" onClick={clearDraftAndRestart}>
            초안 지우고 새로 시작
          </button>
        </div>
      </section>
    );
  }
}
