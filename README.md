# atelier-frontend
Atelier - 예술 작품 커뮤니티·매매 서비스 프론트엔드

## 개발 환경

Node.js 26과 npm 12.2.2를 사용합니다. React 19, TypeScript 6, Vite 8,
Tailwind CSS 4로 구성한 클라이언트 렌더링 SPA입니다.
설치된 npm 버전이 다르면 `npm install --global npm@12.2.2`로 맞춥니다.

```sh
npm ci
npm run dev
```

개발 서버가 출력한 로컬 주소를 브라우저에서 엽니다.

| 명령 | 용도 |
| --- | --- |
| `npm run lint` | ESLint 검사 |
| `npm run typecheck` | TypeScript 타입 검사 |
| `npm run build` | 타입 검사 및 프로덕션 번들 생성 |
| `npm run preview` | 빌드 결과 로컬 확인 |

앱 진입점은 `src/main.tsx`이고 Tailwind 테마 토큰은
`src/index.css`에서 관리합니다. 초기 화면 구동에 필요한 환경변수는 없습니다.
