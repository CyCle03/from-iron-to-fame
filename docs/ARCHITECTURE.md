# 아키텍처와 모듈 설계

## 계층 아키텍처

```mermaid
flowchart TB
  UI["React UI<br/>components · hooks · main"] --> APP["Application use cases<br/>advanceCareerSeason"]
  UI --> QUERY["Domain queries & commands<br/>careerRules · seasonRecap"]
  APP --> DOMAIN["Domain model<br/>game · career"]
  APP --> SIM["Simulation services<br/>tournament"]
  QUERY --> DOMAIN
  SIM --> DOMAIN
  DOMAIN --> LEAF["Pure leaf modules<br/>rank · random · competitionRules"]
  HOOKS["useCareerGame"] --> SAVE["Save adapter<br/>validation · migration · localStorage"]
  SAVE --> DOMAIN
```

의존성은 위에서 아래로만 흐른다. 화면은 시즌 전체 절차를 직접 조립하지 않고 애플리케이션 유스케이스를 호출한다. 엔진은 React·브라우저·애플리케이션 계층을 알지 못한다.

## 실행 의존성 그래프

```mermaid
flowchart LR
  main --> advance["application/advanceCareerSeason"]
  main --> panels["components/*"]
  main --> careerRules
  advance --> game
  advance --> careerRules
  advance --> tournament
  panels --> game
  panels --> career
  career --> gameType["game (type only)"]
  tournament --> random
  tournament --> gameType
  game --> rank
  game --> matchSummary
  game --> career
  save --> gameType
```

점선으로 표현할 법한 `type only` 연결은 빌드 후 사라지는 타입 의존성이다. `scripts/check-architecture.mjs`는 이를 실행 간선에서 제외한 뒤 역방향 의존과 순환을 차단한다.

## 모듈 그래프와 책임

```mermaid
flowchart TB
  subgraph Presentation[Presentation]
    main
    components
    hooks
    constants
  end
  subgraph Application[Application]
    advanceCareerSeason
  end
  subgraph Domain[Domain]
    game
    career
    careerRules
    seasonRecap
    competitionRules
  end
  subgraph Services[Simulation services]
    tournament
    matchSummary
    rank
    random
  end
  subgraph Adapters[Adapters]
    save
    careerCard
  end
  Presentation --> Application
  Presentation --> Domain
  Presentation --> Adapters
  Application --> Domain
  Application --> Services
  Domain --> Services
  Adapters --> Domain
```

- `src/application/advanceCareerSeason.ts`: 참가 자격 확인 → 공식 대회 자동 진행 → 시즌 결산을 하나의 유스케이스로 조정한다.
- `src/application/careerAchievements.ts`: 상태 전후의 신규 대회·수상 기록을 결과→수상→이정표 순서로 정리한다. 연출 큐는 UI 세션에만 존재하고 기록 저장과 분리되어, 건너뛰기나 새로고침이 기록을 변경하지 않는다.
- `src/engine/game.ts`: 커리어 상태와 원자적인 상태 전이를 제공한다.
- `src/engine/career.ts`: 통산 집계·은퇴·명예의 전당 규칙을 담당한다.
- `src/engine/careerRules.ts`: 대회·팀 진입 조건, 대회 무대 해금 상태(`competitionUnlockStatus`)와 다음 목표를 계산하는 순수 정책이다.
- `src/engine/careerGuide.ts`: 역할군별 주요 능력치, 경기력 핵심/보조 능력치 안내, 역할군·배경 맞춤 추천 성장 중점(`recommendStartingFocus`)을 계산하는 순수 선택자다.
- `src/engine/teamRecruitment.ts`: 능력치·명성·랭크·랜덤 요소 기반 팀 후보 생성(`generateTeamCandidates`)과 확률 기반 트라이아웃 지원(`tryJoinTeamCandidate`)을 처리하는 순수 도메인 모듈이다.
- `src/engine/seasonProgress.ts`: 주차 진행, 시즌 전환과 RP 소프트 리셋을 담당한다.
- `src/engine/competitionProgress.ts`: KeG·KEL 참가 결과와 인지도·대회 이력을 갱신한다.
- `src/engine/mastersProgress.ts`: 48팀 필드 생성, 페이즈 CP, LCQ와 시즌 파이널 상태 전이를 담당한다.
- `src/engine/roster.ts`: 주전 교체와 교체 비용을 담당한다.
- `src/engine/contracts.ts`: 재계약 상태 전이를 담당한다.
- `src/engine/tournament.ts`: 마스터즈·KEL 결과 시뮬레이션을 담당한다.
- `src/engine/save.ts`: 저장 데이터 검증·마이그레이션·기본값 보완을 담당한다.
- `src/components/*`: 정책을 계산하지 않고 상태와 유스케이스 결과를 표현한다.
- `src/adapters/assetRegistry.ts`: 실험체 포트레이트·티어 아이콘 URL 매핑 레지스트리(미등록 시 역할군 포인트 컬러 모노그램·기하학 티어 엠블럼 SVG 폴백).
- `src/adapters/soundEngine.ts`: 외부 오디오 에셋 의존성 없는 순수 Web Audio API 효과음 신스 엔진과 음소거 설정 저장(샌드박스 iframe 안전 폴백).
- `src/adapters/themeStorage.ts`: 4종 배경 테마(`lumia`, `emerald`, `crimson`, `light`) 적용과 `localStorage`(`iron-to-fame-theme-v1`) 저장을 담당한다(샌드박스 안전 폴백).
- `src/adapters/leaderboard.ts`: 로컬 명예의 전당 랭킹 저장 및 향후 계정 로그인 기반 원격 리더보드 계약(`LeaderboardAdapter`).
- `src/engine/esportsNews.ts`: 현재 커리어·패치 메타·이적 시장·대회 기록으로 루미아 e스포츠 속보 와이어를 생성하는 순수 선택자.
- `src/engine/milestones.ts`: 기존 커리어 상태에서 16종 영구 업적·트로피 달성률과 진행 텍스트를 계산하는 순수 선택자(저장 스키마 7 호환).
- `src/engine/rivalTracker.ts`: 마스터즈 48팀 스탠딩에서 최인접 라이벌 팀과 7위 파이널 직행 컷라인 격차를 계산하는 순수 선택자.
- `src/engine/squadSynergy.ts`: 3인 스쿼드 메타·조합·2인 시너지·시그니처·역할 밸런스 평가 순수 선택자.
- `src/engine/tournamentHighlights.ts`: 대회 라운드 결과에서 오프닝·체크포인트·파이널 하이라이트 타임라인을 추출하는 순수 함수.
- `src/engine/playerInsights.ts`: 능력치 `S~D` 등급, 리그 기준선, 시즌 패치 노트 적합도, 상단 응답 필요 알림 큐를 계산하는 순수 선택자.
- `src/adapters/elcherlabAuth.ts`: `https://auth.elcherlab.com` 통합 인증(`/api/me`, `/api/login`, `/api/signup`, `/api/logout`) 클라이언트와 `ProfileSession` 변환을 제공한다(`*.elcherlab.com` 호스트에서만 자동 세션 조회).
- `src/adapters/careerStorage.ts`: `CareerStorageAdapter`, `ProfileSaveEnvelope`, `profileStorageKey`(계정별 저장 슬롯 분리), 로컬 `localStorage` 안전 폴백(`memory-only`·`save-failed`)과 향후 계정 로그인 기반 원격 프로필 저장·동기화 어댑터(`createRemoteCareerStorageAdapter`)를 제공한다.
- `src/hooks/useCareerGame.ts`: 저장 어댑터와 선택적 로그인 세션(`ProfileSession`)을 받아 브라우저/원격 저장 수명주기와 UI 상태를 연결한다.
- `src/hooks/useModalDialog.ts`: 저장·시즌 결산·성취 모달의 포커스 순환·복귀와 스크롤 잠금을 공유한다.

## 객체지향과 함수형 경계

상태를 숨기고 여러 규칙을 일관되게 평가해야 하는 개념은 객체로 모델링한다. `HallOfFameCareer`는 한 커리어를 캡슐화하고 `progress()`와 `canReceive()`가 동일한 기준을 공유하게 한다. 외부에는 기존 함수형 API도 어댑터로 유지해 호출부와 저장 호환성을 보존한다.

단일 입력을 새 불변 상태로 바꾸는 게임 행동, 진입 조건, 집계는 순수 함수를 유지한다. 상속 계층은 만들지 않으며 조합과 명시적 타입을 우선한다. 이 기준은 객체를 늘리는 것이 아니라 응집도를 높이고 변경 범위를 줄이는 데 목적이 있다.

## 의존성 규칙

1. `engine`은 `application`, `components`, `hooks`를 가져올 수 없다.
2. `application`은 `components`, `hooks`를 가져올 수 없다.
3. 실행 의존성에 순환이 없어야 한다. 타입 전용 import는 실행 그래프에서 제외한다.
4. UI는 대회 컷·명성·헌액 기준을 중복 정의하지 않고 도메인 선택자를 사용한다.
5. 새 시즌 단위 절차는 `main.tsx`가 아니라 애플리케이션 유스케이스에 추가한다.

```bash
npm run architecture:check
```

## 저장 호환성

브라우저 키 `iron-to-fame-save-v1`을 유지하고 내부 `version`으로 스키마를 관리하며 현재 버전은 7이다. `migrateGameSave`는 알 수 없는 입력과 대회 이력의 각 항목을 검증하고 현재 버전의 필수 필드를 보완하며 공식 대회 이력에 맞지 않는 레거시 인지도를 안전한 범위로 교정한다. `parseProfileEnvelope`/`parseProfileJson`은 기존 raw 저장 JSON과 향후 로그인 기반 `ProfileSaveEnvelope` 포맷을 모두 수용한다. 가져온 JSON은 같은 마이그레이션을 거쳐 미리보기를 보여준 뒤 사용자가 적용할 때만 현재 커리어를 교체한다.

### 루미아 월드(LumiA. Worlds) 이관 경계

- **이관 가능 범위**: `ProfileSaveEnvelope`(`schemaVersion`, `updatedAt`, `accountId`, `save`)와 `CareerStorageAdapter` 경계 덕분에 커리어 세이브 데이터와 랭킹 기록은 `RemoteProfileTransport` 구현체 교체 또는 JSON 내보내기→가져오기로 손실 없이 이관할 수 있다.
- **이관 제외 범위**: `elcherlab-auth`의 회원 자격 증명(`identity.users` 아이디·비밀번호 해시)은 보안 및 개인정보 보호 원칙상 외부 플랫폼으로 직접 이관하지 않는다. 추후 자체 DB 도입 후 루미아 월드 계정과 연결할 때는 비밀번호 이동 없이 **JSON 백업 복원** 또는 **1회성 이관 코드 기반 계정 매핑(`elcherlab_uid → lumia_uid`)**으로 커리어 데이터만 이전한다.
- **1월 5일 루미아 월드 가이드 공개 시 확인 항목**: ① 내장 유저 식별자·클라우드 세이브 SDK 제공 여부, ② 유료화 이후 별도 서버 구축 지원 시 외부 API 연결 허용 여부, ③ 포털 iframe 내 `localStorage`·파일 입출력 허용 범위(`memory-only` 폴백은 적용됨).

## 검증

```bash
npm run check
```

`check`는 형식, 아키텍처 방향, ESLint, TypeScript, 단위·UI 테스트와 배포 빌드를 검증한다. 자동 참가 유스케이스 테스트는 자격 미달 선수의 허위 출전을 막고, 자격을 갖춘 팀 선수의 마스터즈 일정이 한 번의 시즌 진행으로 완료되는지 확인한다.

## 변경 순서

1. 데이터 모델과 저장 마이그레이션을 함께 변경한다.
2. 도메인 정책과 테스트를 먼저 작성한다.
3. 여러 도메인 행동을 묶는 절차는 애플리케이션 계층에 둔다.
4. UI는 검증된 유스케이스와 선택자만 호출한다.
5. 아키텍처 그래프와 배포 문서를 같은 변경에서 갱신한다.
