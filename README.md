# atelier-frontend
Atelier - 예술 작품 커뮤니티·매매 서비스 프론트엔드

## 개발 환경

Node.js 26과 npm 12.2.2를 사용합니다. Vue 3, TypeScript 6, Vite 8,
Tailwind CSS 4로 구성한 클라이언트 렌더링 SPA입니다. 화면은 Vue TSX와 단일 파일 컴포넌트(.vue)로 구성되며 기존 해시 URL을 사용합니다.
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

앱 진입점은 `src/main.ts`이고 Tailwind 테마 토큰은
`src/assets/index.css`에서 관리합니다. 초기 화면 구동에 필요한 환경변수는 없습니다.

공통 UI는 `src/components/ui/`의 Reka UI와 Tailwind CSS 기반 컴포넌트를 사용합니다.
기본 텍스트와 주요 버튼에는 `src/assets/index.css`의 `#1B1B1B` 토큰을 적용합니다.
헤더와 푸터의 로고는 `public/brand/atelier-logo.png`에서 불러옵니다.

### 공지사항과 FAQ 조회

로컬에서 서버를 연결하려면 `.env.local`에 `VITE_API_BASE_URL=http://localhost:8080/api/v1`을 설정하고 개발 서버를 다시 시작합니다. 같은 출처에서 배포할 때는 `/api/v1`을 사용할 수 있습니다. 설정이 비어 있으면 개발 확인용 샘플을 표시합니다.

조회 경로는 `GET /notices?page=0&size=10`, `GET /notices/{id}`, `GET /notices/{id}/files/{fileId}`, `GET /faqs`입니다. 공지 검색에 사용하는 선택 파라미터는 `keyword`, `startDate`, `endDate`이며 날짜는 `YYYY-MM-DD` 형식입니다. 목록은 `{ content, totalPages, totalElements? }`를, FAQ는 배열을 받습니다. 상세·목록 항목의 응답 타입은 `src/services/support.ts`에 정의되어 있습니다.

### 컴포넌트와 애니메이션

- `src/components/ui/`에서 `Button`, 모달을 구성하는 `Dialog`, 로딩 자리표시자 `Skeleton` 같은 기본 UI를 가져옵니다.
- `src/components/shared/`에는 여러 화면에서 쓰는 상세 레이아웃, 빈 상태 메시지, 로딩 이미지, 텍스트 입력 폼을 둡니다.
- 작품 이미지 확대 모달과 작품 카드는 `src/components/artwork/`에 두고, 피드·대회·전시 전용 컴포넌트도 각각의 폴더에 둡니다.
- `src/assets/animations.css`에서 공통 애니메이션과 모션 감소 설정을 관리합니다. 이미지와 스켈레톤은 같은 로딩 애니메이션을 사용합니다.

### 타이포그래피

기본 UI는 Pretendard Variable, 홈 Hero·전시 제목·에디토리얼 제목은 고운돋움을 사용합니다. 글꼴과 크기 토큰은 `src/assets/index.css`에 정의합니다.

`public/fonts/fonts.css`는 글꼴 파일을 로컬에서 불러옵니다. Pretendard는 [v1.3.9 가변 웹폰트](https://github.com/orioncactus/pretendard/tree/v1.3.9/dist/web/variable)이며, 고운돋움은 [공식 저장소](https://github.com/yangheeryu/Gowun-Dodum)의 Regular(400) 굵기입니다. 두 글꼴의 SIL OFL 1.1과 저작권 고지는 각 글꼴 디렉터리의 `OFL.txt`에 포함했습니다.

## v3 프로토타입

메인 화면은 명화 배경, 이달의 전시, 통합 작품 탐색, 공통 그림 주제,
작업실로 구성합니다. 작품 상세와 마이페이지는 해시 URL로 열 수 있습니다.

- `src/services/catalog.ts`는 작품, 작가, 전시, 작업실의 샘플 데이터와 관계를 정의합니다.
- `src/services/mock-api.ts`는 화면에서 호출하는 Mock 작업과 브라우저 저장을 담당합니다.
- 첫 방문에는 비회원으로 시작합니다. 로그인 화면은 휴대폰 번호·이메일·닉네임과 비밀번호를 받고, 회원가입 화면은 휴대폰·이메일 인증, 닉네임 중복 확인, 생년월일과 필수 동의를 받습니다.
- 백엔드 연결 전 시연을 위해 `ssafy / ssafy` 개발 계정으로 로그인할 수 있습니다. 데모 로그인은 브라우저 탭의 세션 동안 유지되며, 로그아웃하면 종료됩니다. 개발 모드 또는 인증 API 주소가 설정되지 않은 빌드에서만 사용할 수 있습니다.
- `VITE_AUTH_API_BASE_URL`을 설정하면 `src/services/auth.ts`의 임시 요청 경로로 인증 서버에 요청합니다. 실제 API 경로, 응답 형식, 세션 방식은 백엔드 계약이 정해질 때 맞춰야 합니다. 그 외 계정은 인증 서버가 없으면 연결 안내를 표시합니다.
- 회원과 작품 정보는 예시이며, 명화는 배경 슬라이드에 사용합니다. 작품과 작업실의 샘플 이미지는 `mock/`의 개별 작품을 웹용으로 변환한 `public/mock/` 파일을 사용합니다.
