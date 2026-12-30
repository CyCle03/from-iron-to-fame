# 광물에서 명전까지

이터널 리턴 소재의 한국어 싱글플레이 선수 육성 시뮬레이션입니다.

## 실행

```bash
npm install
npm run dev
```

검증: `npm run check` (포맷 → 아키텍처 의존성 검사 → 린트 → 타입 검사 → 테스트 → 배포 빌드)

현재 구현: 단계별 선수 생성, 12주 시즌, 랭크·RP, 패치 메타와 실험체 풀, 공식 대회 자동 참가, 48팀 마스터즈·LCQ·시즌 파이널, KEL, 계약·이적·로스터 운영, 통산 기록·수상·수동 은퇴·명예의 전당, 스키마 버전 7 브라우저 자동 저장, 미리보기 기반 JSON 백업·복원, 2단계 확인 데이터 삭제와 시드 기반 시뮬레이션 검증.

저장 가져오기는 수치 정규화와 상태 불변식 검사를 거치며, 은퇴는 모든 진입점에서 2단계로 확인한다. 대회 결과·우승·수상·명전 선정은 기록 저장과 분리된 결과 큐로 표시하고 건너뛸 수 있다. 저장·시즌 결산·성취 모달은 공통 키보드 포커스와 스크롤 잠금 동작을 사용한다.

현재 구조 개선 단계에서는 생성·시즌·팀·대회·보조 화면, 저장 수명주기, 전역 토스트, UI 공통 상수, 랭크·커리어 기록과 참가 정책을 앱·엔진 진입점에서 분리했다. 저장 모달은 포커스 순환·복귀와 배경 스크롤 차단을 지원하며, 주요 표는 모바일 카드로 전환된다. GitHub Actions는 `main` 및 pull request에서 같은 `npm run check`를 실행하며, 배포는 자동화하지 않고 [배포 런북](docs/DEPLOYMENT.md)의 수동·승인 절차를 따른다.

## 문서

- [게임 시스템 설계](docs/GAME_DESIGN.md)
- [구현 로드맵](docs/IMPLEMENTATION_PLAN.md)
- [코드 구조와 개발 원칙](docs/ARCHITECTURE.md)
- [배포 런북](docs/DEPLOYMENT.md)
- [UI/UX 개선 계획](docs/UI_UX_PLAN.md)
- [KEL·마스터즈 대회 구조와 규칙](docs/ESPORTS_RULES.md)
- [랭크·시즌·커리어 시스템](docs/RANK_AND_CAREER_SYSTEMS.md)
- [장기 커리어 밸런스 관측](docs/BALANCE_REPORT.md)
- [공식 자료 출처와 적용 원칙](docs/DATA_SOURCES.md)
- [벤치에서 발롱까지 UI/UX 레퍼런스](docs/BENCH_TO_BALLON_UX_REFERENCE.md)
- [루미아 월드 제출 패키지 및 체크리스트](docs/LUMIA_WORLDS_SUBMISSION.md)
