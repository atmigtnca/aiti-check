const STEPS = [
  { title: '붙여넣기', body: '검사할 한국어 글을 넣습니다.' },
  { title: '검사', body: '점수와 형광펜, 처방을 봅니다.' },
  { title: '프롬프트 복사', body: 'ChatGPT 등에 붙여 넣어 고칩니다.' },
];

export function FirstVisitIntro() {
  return (
    <section className="intro" aria-labelledby="intro-title">
      <h2 id="intro-title" className="intro-title">
        AI 티가 나는 곳을 짚고, 고칠 프롬프트를 만듭니다
      </h2>
      <p className="intro-lead">
        한국어 글에서 AI 티가 나는 표현을 규칙으로 찾아 문장마다 표시하고, 그 진단을 담은 고쳐 쓰기 프롬프트를 만들어 드립니다.
      </p>
      <ol className="intro-steps">
        {STEPS.map((step, index) => (
          <li key={step.title}>
            <span className="intro-step-index" aria-hidden="true">
              {index + 1}
            </span>
            <span>
              <strong>{step.title}</strong> {step.body}
            </span>
          </li>
        ))}
      </ol>
      <p className="intro-privacy">
        검사는 이 브라우저 안에서만 돌고 글은 서버로 보내지 않습니다. 로그인해 기록을 저장할 때만 내 계정에 저장합니다.
      </p>
    </section>
  );
}
