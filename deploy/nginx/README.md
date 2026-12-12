# nginx 설정

`aiti.conf`는 80·443 서버 블록 모두에 같은 보안 헤더를 붙이고, 캐시 정책은 `map` 하나로 정한다. 위치 블록에 `add_header`를 다시 쓰면 상위 블록의 헤더가 통째로 사라지므로, 캐시 정책도 `$aiti_cache_control` 변수로 만들어 서버 수준에서 한 번만 붙인다.

| 헤더 | 값 | 이유 |
| --- | --- | --- |
| `Content-Security-Policy` | `script-src 'self'` 등 | 외부 스크립트·프레임 삽입을 막고, Firebase Auth·Firestore 호스트만 연결로 허용한다. |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains` | 인증서가 있는 443에서만 보낸다. |
| `X-Content-Type-Options` | `nosniff` | 브라우저가 형식을 추측해 스크립트로 실행하는 것을 막는다. |
| `X-Frame-Options` | `DENY` | 오래된 브라우저에서도 클릭재킹을 막는다. |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | 다른 사이트로 경로를 넘기지 않는다. |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` | 쓰지 않는 기기 권한을 닫는다. |
| `Cross-Origin-Opener-Policy` | `same-origin-allow-popups` | 창 분리 공격을 막으면서 로그인 창은 유지한다. |
| `Cache-Control` | `/assets/`는 1년 immutable, 나머지는 `no-cache` | 해시가 붙은 자산만 오래 캐시하고, 앱 껍데기는 배포 때마다 새로 받는다. |
| `Server` | `nginx` | `server_tokens off`로 버전을 숨긴다. |

`connect-src`에 적힌 호스트는 Firebase Authentication(identitytoolkit·securetoken)과 Firestore(firestore.googleapis.com)다. 새 외부 API를 쓰게 되면 이 목록에 함께 적어야 한다. 그 밖의 출처는 브라우저가 막는다.

## 확인

`bash deploy/check.sh`가 설정 문법 검사 뒤 nginx 컨테이너를 띄워 80·443 응답 헤더를 직접 확인한다. 인증서는 검사용으로 그 자리에서 만들고, 캐시 정책이 `index.html`과 정적 자산에 각각 다르게 붙는지, 보안 헤더가 모든 응답에 남는지, gzip이 동작하는지까지 본다. 헤더 하나라도 빠지면 검사가 실패한다.
