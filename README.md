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
`src/assets/index.css`에서 관리합니다. 초기 화면 구동에 필요한 환경변수는 없습니다.

공통 UI는 `src/components/ui/`의 shadcn/ui 컴포넌트를 사용합니다.
기본 텍스트와 주요 버튼에는 `src/assets/index.css`의 `#1B1B1B` 토큰을 적용합니다.
헤더와 푸터의 로고는 `public/brand/atelier-logo.png`에서 불러옵니다.

### 공지사항과 FAQ 조회

백엔드 저장소에서 `docker compose up -d --build`를 실행하면 MySQL, 샘플 데이터와 사진, API가 준비됩니다.
프론트는 `npm run dev`로 실행합니다. 로컬에서는 브라우저와 같은 호스트의 8080 포트를 사용합니다.
다른 서버는 `.env.local`의 `VITE_API_BASE_URL`에 지정합니다. 예를 들어 `http://localhost:8080`을 사용하며 경로 접두사는 없습니다.
배포 빌드는 기본적으로 화면과 같은 출처를 사용합니다.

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
- `src/services/mock-api.ts`는 이전 목업 구현입니다. 현재 화면은 `src/services/community.ts`와 `src/services/api.ts`로 데이터를 받습니다.
- 첫 방문에는 비회원으로 시작합니다. 로그인 화면은 휴대폰 번호·이메일·닉네임과 비밀번호를 받고, 회원가입 화면은 휴대폰·이메일 인증, 닉네임 중복 확인, 생년월일과 필수 동의를 받습니다.
- 개발 모드에서 로그인 화면의 ‘체험 계정으로 시작하기’를 누르면 로컬 API에 공유 체험 세션을 생성합니다. 별도 계정 입력은 필요 없습니다. `VITE_DEMO=false`로 숨길 수 있습니다.
- 홈·커뮤니티·댓글·좋아요·작업실·대회·전시·공지·FAQ는 서버를 사용합니다. API 검증을 위해 로컬 목업과 IndexedDB 읽기 및 쓰기를 껐습니다. 판매·경매는 API 연결 전까지 빈 목록으로 표시됩니다. 기존 브라우저에서 직접 작성한 게시글과 사진은 DB로 자동 전송하지 않습니다.
- `VITE_AUTH_API_BASE_URL`을 설정하면 `src/services/auth.ts`의 임시 요청 경로로 인증 서버에 요청합니다. 실제 API 경로, 응답 형식, 세션 방식은 백엔드 계약이 정해질 때 맞춰야 합니다. 그 외 계정은 인증 서버가 없으면 연결 안내를 표시합니다.
- 회원과 작품 정보는 예시이며, 명화는 배경 슬라이드에 사용합니다. 작품과 작업실의 샘플 이미지는 `mock/`의 개별 작품을 웹용으로 변환한 `public/mock/` 파일을 사용합니다.
