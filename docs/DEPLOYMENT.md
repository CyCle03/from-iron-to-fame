# 배포 런북

이 문서는 From Iron to Fame의 정적 빌드 산출물을 `fame.elcherlab.com`에 수동 배포하는 절차다. 자동 배포 스크립트나 CI 배포 job은 없다. **서버 쓰기, 설치, 서비스 재시작, Caddy reload, 배포는 작업 범위와 대상을 명시해 승인받는다.** 2026-11-16 초기 조사와 중단 세션 복구는 읽기 전용으로 수행했다. 이후 사용자가 로컬 테스트 통과를 조건으로 문서 갱신·dev/main 반영·커밋·원격 push·서버 배포를 승인했다. 이번 배포는 기존 Caddy 설정·루트·서비스를 유지하는 아래의 실제 디렉터리 교체 절차로 한정한다. 제안된 심볼릭 링크 레이아웃 이전과 공유 Caddy reload는 실행하지 않는다.

## 확인된 현재 상태

2026-11-16 읽기 전용 조사로 확인한 값이다. Caddy 파일의 행 번호와 실제 서비스 상태는 변경 직전에 다시 확인한다.

- 접속: `ssh oracle-elcherlab` (이 프로젝트 전용 별칭, 지식 저장소의 공통 규칙이 아님)
- 서버: Ubuntu 22.04.5
- 웹 서버: Caddy 한 인스턴스가 여러 호스트(관측 당시 12개)를 함께 서비스한다.
- 설정 파일: `/etc/caddy/Caddyfile`, `fame.elcherlab.com` 블록은 관측 당시 295–311행
- 문서 루트: `/home/ubuntu/from-iron-to-fame/dist`
- Caddy admin API의 설정 GET과 파일 내용이 일치했고, `https://fame.elcherlab.com/`는 HTTPS 200을 반환했다.
- 초기 조사의 설정 일치·도달성만으로 실제 플레이나 산출물 일치를 주장하지 않았다. 후속 배포 검증 결과는 아래 완료 기록을 따른다.
- 현재 문서 루트는 심볼릭 링크가 아닌 실제 디렉터리다. 제안된 `releases/current` 이전은 적용하지 않았고, 이번에는 기존 루트를 유지하며 `backups`만 생성했다.

## 빌드와 산출물

- 빌드와 검증은 로컬 또는 CI에서만 한다. 서버에 Node 빌드 환경을 설치하지 않는다.
- Node 22(CI 기준)에서 `npm ci` 후 `npm run check`를 실행한다. 2026-11-16 로컬 점검 환경은 Node 22.23.5였고 기본 Node는 24.19.0이었다. `check`는 `format:check → architecture:check → lint → typecheck → test → build` 전체다.
- 배포 산출물은 저장소의 `dist/` 내용이다. `dist/index.html`은 `/assets/...` 같은 루트 절대 경로를 참조하므로 반드시 `https://fame.elcherlab.com/` 루트에서 제공하고, 하위 경로 배포로 바꾸지 않는다.
- `check`의 build 단계는 작업 트리의 `dist/`를 다시 쓴다. 배포 기준은 같은 실행의 소스 커밋과 `dist/` 해시이며, 실행 뒤 변경 상태를 확인한다.
- 같은 origin을 유지한다. 저장 키 `iron-to-fame-save-v1`을 포함한 localStorage 데이터는 origin 기준이므로 도메인·스킴이 바뀌면 기존 저장과 분리된다.
- 2026-11-16 문서 정정과 LF 교정 후 Windows 10.0.26300 x64, Node 24.19.0, npm 11.15.0에서 `npm run check` 전체가 종료 코드 0으로 통과했다. 아키텍처 35모듈, 13개 파일 62개 테스트와 Vite 빌드를 포함한다. 이 단계에서는 Node 22 CI, 브라우저 플레이와 서버 배포를 검증하지 않았다. 이후 로컬 UI 스모크와 운영 비교 결과는 아래 기록을 따른다.
- CI는 검증과 빌드까지만 하고 산출물을 배포하지 않는다. 산출물 전송과 서버 반영은 사람이 승인 후 수행한다.

## 로컬 산출물과 원격 일치 조사

- 초기 산출물 조사 기준 커밋은 `0c13ec7`이다. Git 추적 중인 `dist/`는 `index.html`, CSS, JS 세 파일이며 마지막 변경은 `35b10a2`다. `35b10a2..0c13ec7` 사이에 `src`, `index.html`, `vite.config.ts`, `package.json`, lockfile 변경이 없음을 `git diff`로 확인했다. 이는 초기 조사 기록이며 당시에는 빌드를 실행하지 않았다. 아래 인덱스 해시는 이후 재빌드 산출물의 해시를 대신하지 않는다.
- 2026-11-16 초기 조사에서 저장소 인덱스의 LF 내용 기준 SHA-256은 다음과 같다. 당시 Windows 작업 트리는 CRLF여서 작업 트리 해시는 이 값과 달랐다. 이 값은 초기 인덱스의 스냅샷이며, 배포 시에는 실제 검증 실행으로 생성한 산출물의 해시를 새로 기록한다.
  - `dist/index.html`: `2bc8133791e22c42b84c24f9bcf1686f170e42a4457e39c9b271b992c7456295`
  - `dist/assets/index-BDauIeG5.css`: `e640d0f93ad2fa3267404f4a7ca43fa923c284087f83455b50a51d47911cac92`
  - `dist/assets/index-DO-tDXe0.js`: `1bd92addbae67115ef7f7b20aaa073024f86673bb967b43243e4390fbecc8fc4`
- `.prettierignore`에 `dist`가 포함되어 있어 `npm run format`은 `dist/`를 다시 쓰지 않는다. 따라서 포맷터만 적용한 작업 트리의 `dist/`는 CRLF로 남을 수 있다. 배포에는 같은 커밋에서 `npm run check`의 build 단계로 새로 만든 산출물을 사용하고 그 실행에서 나온 해시를 기록한다. 기존 추적 `dist/`를 그대로 올릴 때는 별도 승인 범위에서 EOL과 해시를 확인한다.
- 후속 배포 전 조사에서 로컬 재빌드 `index.html`·CSS·JS와 원격 실제 파일의 SHA-256 세 개가 모두 위 값과 일치했다. HTTPS 200이나 파일 해시는 실제 게임 플레이의 증거를 대신하지 않으므로 브라우저 스모크를 별도로 수행한다.
- 후속 읽기 전용 조사에서 원격 소스 체크아웃도 `0c13ec7b3fe774d4acd2e55818ac85a1d0df1513`이며 미커밋 변경이 없음을 확인했다. 이번 릴리스는 원격 소스를 승인된 main 커밋으로 fast-forward하고, 로컬에서 검증한 산출물을 별도로 전송한다. 서버에서 빌드하지 않는다.
- 승인된 읽기 전용 조사에서는 받은 응답을 먼저 파일로 저장한 뒤 로컬 산출물과 비교한다. 아래 명령의 `<asset>`은 응답의 `index.html`이 참조하는 실제 파일명으로 바꾼다.

```bash
curl -fsS https://fame.elcherlab.com/ -o /tmp/fame-index.html
sha256sum /tmp/fame-index.html dist/index.html
curl -fsS https://fame.elcherlab.com/assets/<asset> -o /tmp/fame-asset
sha256sum /tmp/fame-asset dist/assets/<asset>
```

- 해시가 다르면 오래된 배포, 캐시, 다른 체크아웃 중 무엇인지 단정하지 않는다. 응답 헤더와 시각, 커밋, 서버의 실제 파일 해시를 추가로 조사하고 사실만 기록한다.

## 로컬 UI 스모크와 이번 배포 방식 (2026-11-16)

- `npm exec --no -- vite preview --host 127.0.0.1 --port 4173 --strictPort`로 검증된 `dist/`를 제공하고 Ego Chromium에서 실제 UI를 조작했다. Node 24.19.0·npm 11.15.0·Windows 10.0.26300 x64 환경이다.
- 실제 데스크톱 1920×956에서 홈, 모바일 에뮬레이션 390×844에서 홈과 기록 화면을 확인했다. 모바일 문서 폭은 390px로 가로 넘침이 없었다. 새 커리어 4단계, 시즌 진행과 결산 3단계, 새로고침 후 자동 저장 유지, JSON 백업·미리보기·적용, 저장 모달 Tab 순환·Escape·포커스 복귀가 동작했다.
- 합성 선수로 S12·2163 RP를 백업하고 S13까지 진행했다. 파일 미리보기는 현재 저장을 바꾸지 않았고, 적용 후 S12·2163 RP로 돌아왔으며 저장 객체 전체가 다운로드한 JSON과 deep equality로 일치했다. 기존 사용자 저장을 지우거나 덮어쓰지 않았다.
- 스모크 범위에서 배포 차단 오류는 발견하지 않았다. 실기기·스크린리더·전체 커리어와 기존 구현 격차의 해결을 주장하지 않는다. 기존 구현 격차는 [구현 로드맵](IMPLEMENTATION_PLAN.md)의 인벤토리를 따른다.
- 기존 루트 `/home/ubuntu/from-iron-to-fame/dist`를 유지한다. 서버의 `backups/<release-id>/`에 기존 dist 아카이브와 Caddyfile 사본·해시, 이전 소스 커밋을 보관한다. 다른 사이트 설정은 서버 밖으로 복사하지 않는다.
- 로컬에서 만든 산출물과 SHA-256 매니페스트를 전송해 `dist.next-<release-id>`에서 검증한다. 두 디렉터리가 같은 파일시스템이고 Caddy가 경로를 읽을 수 있는지 확인한다. 이전 index가 참조하는 해시 자산은 전환 후에도 유지한다.
- Linux `renameat2(RENAME_EXCHANGE)`로 검증된 스테이징과 실제 `dist`를 원자 교환한다. 이 API를 사용할 수 없으면 중단하며 비원자적 삭제·덮어쓰기로 대체하지 않는다. 교환 후 스테이징 경로에는 이전 dist가 남으므로 공개 URL·자산 해시·실제 UI 검증이 끝날 때까지 보존한다.
- 실패 시 같은 두 경로를 다시 원자 교환해 이전 dist를 복원한다. UI 검증 성공 후 이전 dist를 백업 아래 `previous-dist`로 이동하고 `release.json`의 `previousDist`를 갱신한다. 이후 롤백은 이 저장 경로와 실제 dist를 교환한다. 소스 커밋도 메타데이터로 기록하며 작업 트리 reset이나 강제 push를 하지 않는다. 백업과 이전 dist는 삭제하지 않는다.
- 이 방식은 Caddyfile 변경·validate·reload를 필요로 하지 않는다. 공유 설정 파일 해시·Caddy 활성 상태와 다른 호스트의 전후 응답을 비교하고, 운영 게임에서 새 커리어·시즌 진행·저장 유지를 별도로 확인한다. 아래 심볼릭 링크 이전 절차와 혼용하지 않는다.

## 배포 완료 기록 (2026-11-16)

- 릴리스: `20261116T071457Z-1211591`, 산출물 기준 커밋: `12115917c1195e31ce9db661b87ef2d8abfd7d7b`. 프로젝트 `dev`·`main`에 같은 커밋을 push했고 KB 변경은 별도 저장소·커밋으로 반영했다.
- [Quality 실행 43822324845](https://github.com/CyCle03/from-iron-to-fame/actions/runs/43822324845)가 Ubuntu·Node 22 설정에서 `npm ci`와 전체 `npm run check`를 통과했다. 액션 자체의 Node 20 런타임 폐기 및 runner 이미지 이전 경고는 남아 있으며 이번 범위에서 액션 버전을 바꾸지 않았다.
- `/home/ubuntu/deployments/from-iron-to-fame/backups/20261116T071457Z-1211591/`에 기존 dist·Caddyfile·SHA-256·이전 소스 커밋과 전후 호스트 응답·배포 영수증을 보존했다. 원격 소스를 fast-forward한 뒤 스테이징 해시 3개를 검증하고 `renameat2(RENAME_EXCHANGE)` 교체에 성공했다. 롤백용 디렉터리는 같은 백업 아래 `previous-dist`다.
- 공개 HTTPS의 HTML·CSS·JS 해시 3개가 로컬 매니페스트와 일치했다. 이번 산출물은 배포 전 파일과도 동일하므로 게임 기능 변경 배포가 아니라 검증·운영 기준선 확정이다.
- Caddyfile과 admin API 적용 설정 해시가 전후 동일하고 Caddy는 활성 상태였다. 설정 변경·재시작·reload는 하지 않았다. 공유 호스트 12개의 직접 origin 응답 코드가 모두 사전 기준과 같았으며, 사전부터 존재한 404 응답 1개도 그대로다. 이를 모든 서비스 기능의 정상 판정으로 확대하지 않는다.
- 운영 브라우저에 기존 저장이 없음을 확인한 뒤 합성 커리어를 생성해 S12·2238 RP까지 시즌을 진행했다. 새로고침 후 저장 문자열이 유지됐고 1908×944 홈과 390×844 기록 화면을 확인했다. 모바일 문서 폭은 390px였다. 운영 스모크 중 관측한 런타임 예외·실패 요청은 없었다.
- 테스트가 만든 저장만 이름을 확인해 정리하고 기존 사용자 저장·쿠키·다른 사이트 데이터는 건드리지 않는다. 실기기·스크린리더·전체 커리어 검증 및 심볼릭 링크 레이아웃 이전은 미실행이다.

## 배포 완료 기록 (2026-11-25)

- 사용자 승인으로 기능 커밋 `5ad8234d415433f68dfff3b02d6727c7b91b9a2b`를 dev·main에 반영했다. [Quality 실행 45513379215](https://github.com/CyCle03/from-iron-to-fame/actions/runs/45513379215)가 Ubuntu·Node 22 설정에서 `npm ci`와 `npm run check`를 통과했다. 로컬 Windows·Node 24.19.0·npm 11.15.0의 전체 게이트도 38모듈·16파일 79테스트·빌드까지 통과했다.
- 최초 릴리스 `20261124T235106Z-5ad8234`는 원자 교체 후 Python urllib 공개 해시 요청이 Cloudflare HTTP 403·오류 1010으로 차단되어 자동 롤백했다. 롤백 뒤 origin과 일반 curl은 HTTP 200이었다. 이는 게임 오류나 파일 권한 실패로 확인된 것이 아니라 HTTP 클라이언트별 응답 차이다.
- 사용자가 재배포를 별도 승인했다. 설정·WAF 변경 없이 런북의 curl 검증을 사용한 릴리스 `20261124T235106Z-5ad8234-r2`가 공개 해시 검사와 실제 브라우저 스모크를 통과했다. 릴리스 ID는 UTC이며 문서 날짜는 로컬 날짜다.
- 기존 루트 `/home/ubuntu/from-iron-to-fame/dist`를 유지하고 `renameat2(RENAME_EXCHANGE)`로 교체했다. 두 시도의 백업·원본 모드 변경 기록·영수증을 `/home/ubuntu/deployments/from-iron-to-fame/backups/`의 각 릴리스 디렉터리에 보존했다. 성공 릴리스의 롤백 경로는 `20261124T235106Z-5ad8234-r2/previous-dist`다. 첫 실패 시도의 스테이징도 삭제하지 않았다.
- 공개 HTML·JS·CSS 세 파일의 SHA-256이 아래 로컬 매니페스트와 일치했다. 이전 해시 자산을 새 dist에도 유지해 이전 HTML을 가진 클라이언트의 자산 요청을 보존했다.

| 산출물                      | SHA-256                                                            |
| --------------------------- | ------------------------------------------------------------------ |
| `index.html`                | `c7ec582c5f638217edc82b2a89f8858c5b8edc5d1fbd6ec5201c2aab7870ee15` |
| `assets/index-DqAET1wH.js`  | `2ca4c45b41f2c7015bdf61fc125414b3b206d28c7883b66428f1bd4e92ffef79` |
| `assets/index-YfFWKHuy.css` | `c9a2df7899d553739e4ac2f433fcc97c6fc8f33480c27302f0deafd3a583ac4c` |

- Caddyfile·적용 설정 해시와 활성 상태가 전후 같았다. 공유 호스트 12개의 직접 origin 응답도 전후 같았다(200 9개, 301 1개, 307 1개, 기존 404 1개). 설정 변경·설치·재시작·reload는 하지 않았다. 호스트별 실제 서비스 기능 전체의 정상 판정은 아니다.
- 운영 Ego Chromium에서 저장이 비어 있음을 확인한 뒤 합성 커리어를 UI로 생성했다. S12·9078 RP까지 진행해 KeG 성취 큐, Escape 후 시즌 결산 포커스·스크롤 잠금, 다시 Escape 후 새로고침의 저장 문자열 완전 일치와 중복 연출 없음, 1424×928·390×844 화면을 확인했다. 모바일 문서 폭은 390px, 닫기는 44px이었다. 검증 후 이름을 확인한 테스트 커리어만 UI의 삭제 확인으로 정리했다. 실기기·스크린리더·전체 커리어는 미검증이다.
- 서버 소스 checkout의 fast-forward는 이미 교체된 `dist/index.html` 및 새 해시 자산을 덮을 수 있어 Git이 거부했다. `reset`·`stash`·강제 checkout을 하지 않고 기존 checkout HEAD `1337e85`를 유지했다. **서비스되는 정적 산출물의 소스는 `5ad8234`이고 서버 checkout HEAD와 다르다.** 실제 배포 기준과 롤백은 성공 릴리스 `release.json`·매니페스트로 판단하며, 서버 checkout에서 재빌드하지 않는다.
- 기능 커밋의 main 반영은 후속 PR 요청 전에 완료됐다. 이후 배포·검증 기록은 별도 release 브랜치에서 main 대상 PR로 검토한다. KB는 프로젝트와 별도 저장소·커밋으로 관리한다.

## 배포 완료 기록 (2026-12-30)

- 사용자 승인으로 PR #2(`feat/lumia-worlds-quality-upgrade` → `main`, 머지 커밋 `44fa4e3`)를 `main`에 반영했다. 로컬 Windows·Node `v22.18.0`·npm `11.4.1`에서 `npm run check`(포맷 → 58모듈 아키텍처 → 린트 → 타입 → 36파일 131테스트 → Vite 빌드) 전체가 통과했다.
- 릴리스 ID: `20261230T145100Z-44fa4e3`. 기존 문서 루트 `/home/ubuntu/from-iron-to-fame/dist`를 유지하고 백업(`/home/ubuntu/deployments/from-iron-to-fame/backups/20261230T145100Z-44fa4e3/`)과 이전 해시 자산 보존 후 `renameat2(RENAME_EXCHANGE)` (`aarch64`)로 무중단 원자 교체했다. 롤백 경로는 같은 백업 아래 `previous-dist`다.
- 공개 HTTPS (`https://fame.elcherlab.com/`) 응답 3개 파일의 SHA-256이 로컬 산출물과 모두 일치했다.

| 산출물                      | SHA-256                                                            |
| --------------------------- | ------------------------------------------------------------------ |
| `index.html`                | `335e7e972db98c5c7a344089187f7c68d233f18978023c9dadb6545a28ef5f65` |
| `assets/index-CWk4fgeI.css` | `86285e9298eb118897f8b5de4d52932b438a31b4ecc0f4cd252d206273e59498` |
| `assets/index-J0nFq9rr.js`  | `584486f565cec7d9575eb06673564a26d45a1df0c5f802d910c80798b5ca3d9d` |

- Caddyfile 해시(`01d24572ccde6f1d208be9d99134f5204b9c96e52b5b705a80915c2e0bf58371`)가 전후 동일하고 Caddy는 `active` 상태를 유지했다. 설정 변경·설치·재시작·reload는 수행하지 않았다.
- 운영 Ego Browser(`https://fame.elcherlab.com/`, `1440×900`) 스모크에서 티어 엠블럼(1), 루미아 e스포츠 속보(2), 16종 커리어 업적 진열장(16) 렌더링을 확인한 뒤 테스트로 생성한 합성 저장만 정리했다.

## 배포 완료 기록 (2027-01-02)

- 사용자 승인으로 기능·테스트 환경 커밋 `4022408`을 `main`에 반영하고 원격 푸시했다. 로컬 Windows·Node `v26.15.1`·npm `11.21.3`에서 `vitest.config.ts`(Node 25+ `--no-experimental-webstorage` 호환)와 `.nvmrc`(`22`) 적용 후 `npm run check`(포맷 → 59모듈 아키텍처 → 린트 → 타입 → 38파일 139테스트 → Vite 빌드) 전체가 통과했다.
- 로컬 Vite preview(`1280×800`, `390×844`) 브라우저 스모크에서 역할군·배경 맞춤 추천 능력치 자동 선택, 경기력 핵심 6종/보조 2종 안내, 미스릴/인지도 달성 전 `시즌·대회` 잠금 화면과 4단계 로드맵, 콘솔 오류 0건·가로 넘침 없음을 확인했다.
- 릴리스 ID: `20270102T020100Z-4022408`. 기존 문서 루트 `/home/ubuntu/from-iron-to-fame/dist`를 유지하고 백업(`/home/ubuntu/deployments/from-iron-to-fame/backups/20270102T020100Z-4022408/`)과 이전 해시 자산 보존 후 `renameat2(RENAME_EXCHANGE)` (`aarch64`)로 무중단 원자 교체했다. 롤백 경로는 같은 백업 아래 `previous-dist`다.
- 공개 HTTPS (`https://fame.elcherlab.com/`) 응답 3개 파일의 SHA-256이 로컬 산출물과 모두 일치했다.

| 산출물                      | SHA-256                                                            |
| --------------------------- | ------------------------------------------------------------------ |
| `index.html`                | `4a02ab1f8c6f113014cd4ba42b2c5ae90ff234ff3b5fdf8b94477d0cf8a1ad0d` |
| `assets/index-QqoUwhUR.css` | `85ec61cfcfbb8daa7ccd92343e3c04540ab303ed33e8a4ec3cf35bf577f895ba` |
| `assets/index-CVgA4eIj.js`  | `43f7e7ba4bbf87ff525880e9b43976d769e127f060dde527546b528342310a7f` |

- Caddyfile 해시(`d4038ddb3960a4a33342f1a52eb97ce481431000dce4644efd5cc72a90a496b4`)가 전후 동일하고 Caddy는 `active` 상태를 유지했다. 설정 변경·설치·재시작·reload는 수행하지 않았다.
- 운영 브라우저(`https://fame.elcherlab.com/`) 비파괴 스모크에서 HTTP 200, 콘솔 오류 0건, 6개 역할군 카드의 `주요 능력치` 표기와 3단계 `추천 성장 중점`·`경기력 핵심 능력치 (6종)`·`보조 능력치 (2종)` 렌더링을 확인했다.

## 배포 완료 기록 (2027-01-02 · 2차)

- 사용자 승인으로 솔로 스쿼드 HUD 숨김·능력치/명성/랜덤 기반 트라이아웃 커밋 `86d12dd`를 `main`에 반영하고 원격 푸시했다. 로컬 Windows·Node `v26.15.1`·npm `11.21.3`에서 `npm run check`(포맷 → 60모듈 아키텍처 → 린트 → 타입 → 40파일 144테스트 → Vite 빌드) 전체가 통과했다.
- 로컬 Vite preview(`1280×800`, `390×844`) 브라우저 스모크에서 아이언 솔로 HUD 숨김·팀 구하기 잠금, 미스릴 트라이아웃 3개 후보 지원→합격→대시보드 3인 스쿼드 HUD 개방, 콘솔 오류 0건을 확인했다.
- 릴리스 ID: `20270102T020946Z-86d12dd`. 기존 문서 루트 `/home/ubuntu/from-iron-to-fame/dist`를 유지하고 백업(`/home/ubuntu/deployments/from-iron-to-fame/backups/20270102T020946Z-86d12dd/`)과 이전 해시 자산 보존 후 `renameat2(RENAME_EXCHANGE)` (`aarch64`)로 무중단 원자 교체했다. 롤백 경로는 같은 백업 아래 `previous-dist`다.
- 공개 HTTPS (`https://fame.elcherlab.com/`) 응답 3개 파일의 SHA-256이 로컬 산출물과 모두 일치했다.

| 산출물                      | SHA-256                                                            |
| --------------------------- | ------------------------------------------------------------------ |
| `index.html`                | `d7cc854f058a9e366dd225e17b9e3e2864854176aec99210a1ca84d632cfb704` |
| `assets/index-awlZO47W.css` | `c34dc704b1cc80f85cb0a3cd42e930a77f0f6dcef290a416707424c8f046ca19` |
| `assets/index-VYtMvHUZ.js`  | `bb28739e4f400bf64843a4ef3591e7b08c3cdc4feef7426e440dfaa980ba95d2` |

- Caddyfile 해시(`d4038ddb3960a4a33342f1a52eb97ce481431000dce4644efd5cc72a90a496b4`)가 전후 동일하고 Caddy는 `active` 상태를 유지했다. 설정 변경·설치·재시작·reload는 수행하지 않았다.

## 배포 완료 기록 (2027-01-02 · 3차)

- 사용자 승인으로 대시보드 `내 실험체 폭` 요약 패널(`ExperimentPoolOverview`)과 숙련도 게이지 커밋 `8a77e47`을 `main`에 반영하고 원격 푸시했다. 로컬 Windows·Node `v26.15.1`·npm `11.21.3`에서 `npm run check`(포맷 → 61모듈 아키텍처 → 린트 → 타입 → 41파일 145테스트 → Vite 빌드) 전체가 통과했다.
- 릴리스 ID: `20270102T021618Z-8a77e47`. 기존 문서 루트 `/home/ubuntu/from-iron-to-fame/dist`를 유지하고 백업(`/home/ubuntu/deployments/from-iron-to-fame/backups/20270102T021618Z-8a77e47/`)과 이전 해시 자산 보존 후 `renameat2(RENAME_EXCHANGE)` (`aarch64`)로 무중단 원자 교체했다. 롤백 경로는 같은 백업 아래 `previous-dist`다.
- 공개 HTTPS (`https://fame.elcherlab.com/`) 응답 3개 파일의 SHA-256이 로컬 산출물과 모두 일치했다.

| 산출물                      | SHA-256                                                            |
| --------------------------- | ------------------------------------------------------------------ |
| `index.html`                | `60bca5708f5bb671083d044feed1936f30039e9c4a06ec7409ce38a1511afa8b` |
| `assets/index-CeSMiXQ_.css` | `4b49a467499853782c203fb9512e8582c91a8110b8ed99aab47111fdcc5ad81e` |
| `assets/index-DvRtmuhz.js`  | `0ef7cd69180450b156f74b986c3aba9823b5214731a9993aad3e896d6af9f79a` |

- Caddyfile 해시(`d4038ddb3960a4a33342f1a52eb97ce481431000dce4644efd5cc72a90a496b4`)가 전후 동일하고 Caddy는 `active` 상태를 유지했다. 설정 변경·설치·재시작·reload는 수행하지 않았다.

## 배포 완료 기록 (2027-01-02 · 4차)

- 사용자 승인으로 전환 애니메이션·4종 배경 테마(`themeStorage`/`ThemeSwitcher`)·피드백 모달(`FeedbackModal`) 커밋 `2518dad`를 `main`에 반영하고 원격 푸시했다. 로컬 Windows·Node `v26.15.1`·npm `11.21.3`에서 `npm run check`(포맷 → 65모듈 아키텍처 → 린트 → 타입 → 43파일 149테스트 → Vite 빌드) 전체가 통과했고, `ego-browser`(ego lite) 로컬 검증에서 4종 테마 전환·저장, 피드백 모달, 시즌 진행 오버레이 후 결산 모달 도달, 가로 넘침 없음을 확인했다.
- 릴리스 ID: `20270102T022921Z-2518dad`. 기존 문서 루트 `/home/ubuntu/from-iron-to-fame/dist`를 유지하고 백업(`/home/ubuntu/deployments/from-iron-to-fame/backups/20270102T022921Z-2518dad/`)과 이전 해시 자산 보존 후 `renameat2(RENAME_EXCHANGE)` (`aarch64`)로 무중단 원자 교체했다. 롤백 경로는 같은 백업 아래 `previous-dist`다.
- 공개 HTTPS (`https://fame.elcherlab.com/`) 응답 3개 파일의 SHA-256이 로컬 산출물과 모두 일치했다.

| 산출물                      | SHA-256                                                            |
| --------------------------- | ------------------------------------------------------------------ |
| `index.html`                | `1d74e152e6c980cd6c12b1c21f4d69d0f30ebccb5d8574f814bbed0f940a4763` |
| `assets/index-C-saT_aS.css` | `c5cf67a07cf2ee3e670f490caadee1392ffd6770d554fe7ce5a45ba8dd5080e6` |
| `assets/index-D1ebb_3f.js`  | `e0cee639557628f904681f23348be55ec9652e094e2b4361da9041d69b5d4533` |

- Caddyfile 해시(`d4038ddb3960a4a33342f1a52eb97ce481431000dce4644efd5cc72a90a496b4`)가 전후 동일하고 Caddy는 `active` 상태를 유지했다. 설정 변경·설치·재시작·reload는 수행하지 않았다.

## 제안 심볼릭 링크 레이아웃 (미적용)

```text
/home/ubuntu/deployments/from-iron-to-fame/
  releases/<release-id>/   # 릴리스마다 고정된 dist 내용
  current -> releases/<release-id>
  previous -> releases/<previous-id>
  backups/<release-id>/
```

- release-id는 UTC 시각과 커밋 짧은 SHA를 조합한다(예: `20261116T120000Z-0c13ec7`).
- `current` 심볼릭 링크와 릴리스 디렉터리는 같은 파일시스템에 두어 rename 기반 교체가 원자적이게 한다.
- 릴리스 디렉터리는 배포 후 수정하지 않는다. 변경은 새 release-id로 만든다.
- 제안 이전을 실행할 경우 기존 `/home/ubuntu/from-iron-to-fame/dist`는 초기 백업·롤백 대상으로 남긴다. 이번 배포에서는 여전히 실제 서비스 루트다.
- 이번에는 `backups/<release-id>`만 생성했다. `releases`·`current`·`previous`는 만들지 않았고 Caddy 루트도 바꾸지 않았다.

## 1회 이전: 실제 디렉터리에서 릴리스 계층으로

현재 루트는 비어 있지 않은 실제 디렉터리이므로 `mv`로 심볼릭 링크를 그 위에 원자적으로 덮을 수 없다. 링크를 디렉터리 안으로 옮기거나 실패할 수 있으므로, 아래처럼 Caddy 루트를 새 `current`로 바꾸는 1회 이전을 별도 승인받아 수행한다.

1. 읽기 전용으로 현재 상태를 다시 확인한다. `readlink -f /home/ubuntu/from-iron-to-fame/dist`가 자기 자신을 가리키는지(아직 링크가 아닌지), Caddy 실행 사용자와 경로 탐색 권한(`ps`, `namei -l`), Caddyfile의 해당 블록과 행 번호, admin API의 적용 설정을 확인한다.
2. 기존 `dist`와 Caddyfile을 백업하고 무결성을 검증한다. Caddyfile에는 다른 사이트 설정이 있을 수 있으므로 서버 밖 저장소·KB·보고에 복사하지 않는다.

```bash
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
install -d -m 0750 "/home/ubuntu/deployments/from-iron-to-fame/backups/$STAMP"
tar -C /home/ubuntu/from-iron-to-fame -czf "/home/ubuntu/deployments/from-iron-to-fame/backups/$STAMP/old-dist.tgz" dist
cp -a /etc/caddy/Caddyfile "/home/ubuntu/deployments/from-iron-to-fame/backups/$STAMP/Caddyfile"
tar -tzf "/home/ubuntu/deployments/from-iron-to-fame/backups/$STAMP/old-dist.tgz"
sha256sum "/home/ubuntu/deployments/from-iron-to-fame/backups/$STAMP/old-dist.tgz" "/home/ubuntu/deployments/from-iron-to-fame/backups/$STAMP/Caddyfile" > "/home/ubuntu/deployments/from-iron-to-fame/backups/$STAMP/SHA256SUMS"
sha256sum -c "/home/ubuntu/deployments/from-iron-to-fame/backups/$STAMP/SHA256SUMS"
```

3. 새 릴리스를 스테이징한다. 로컬 산출물에서 `dist` 루트 기준 상대 경로로 `SHA256SUMS`를 만들어 함께 전송하고, 서버에서는 받은 파일을 그 매니페스트로 검증한다. 매니페스트를 서버에서 다시 만들면 자기 검증이 되므로 사용하지 않는다.

```bash
REL="/home/ubuntu/deployments/from-iron-to-fame/releases/<release-id>"
install -d -m 0755 "$REL"
# 승인된 방법으로 dist 내용과 SHA256SUMS를 $REL로 전송한 뒤
cd "$REL"
sha256sum -c SHA256SUMS
test -s index.html
grep -oE '/assets/[^"]+' index.html
chmod -R a+rX "$REL"
namei -l "$REL/index.html"
```

4. `index.html`이 참조하는 모든 `/assets/...` 파일이 같은 릴리스에 있고 읽기 가능한지 확인한다. Caddy 실행 사용자가 상위 경로를 탐색할 수 없으면 200 대신 403/404가 날 수 있으므로 `namei -l`로 확인한다.
5. `current` 심볼릭 링크를 새 릴리스에 만들고 `readlink`로 값을 확인한다. 명령 예시는 `ln -s "releases/<release-id>" /home/ubuntu/deployments/from-iron-to-fame/current`다. 이 시점에는 Caddy 루트가 아직 기존 `dist`라서 공개 영향이 없다.
6. Caddyfile의 `fame.elcherlab.com` 블록에서 `root`만 `/home/ubuntu/deployments/from-iron-to-fame/current`로 바꾼다. 다른 호스트 블록, 도메인, TLS 설정은 바꾸지 않는다.
7. 변경 diff가 해당 블록 하나인지 확인하고 `sudo caddy validate --config /etc/caddy/Caddyfile`을 실행한다. 실제 reload 방법과 유닛 이름은 변경 전에 확인한다. 예시는 `sudo systemctl reload caddy`이며, 이 문서에서 유닛 이름을 확인한 것은 아니다.
8. reload 후 admin API의 설정 GET이 새 루트를 가리키는지, `fame.elcherlab.com`의 index와 자산이 200인지, 응답 해시가 새 릴리스와 같은지 확인한다.
9. reload는 공유 Caddy의 다른 호스트에도 영향을 준다. 변경 전에 다른 호스트의 기대 응답을 읽기 전용으로 기록하고, reload 후 같은 목록을 다시 확인한다. 호스트 목록은 Caddyfile에서 읽되 문서나 저장소에 비공개 호스트를 복제하지 않는다.
10. 검증·reload·smoke 중 하나라도 실패하면 백업한 Caddyfile을 그대로 복원하고 다시 validate·reload한 뒤 기존 `dist`가 서비스되는지 확인한다. 기존 디렉터리는 삭제하지 않았으므로 이것이 1회 이전의 롤백 경로다.
11. 성공 후에도 기존 `dist`와 백업은 승인 전까지 삭제하지 않는다.

## 일반 릴리스 (1회 이전 후)

1. 기준 커밋에서 `npm ci`와 `npm run check`가 실제로 통과한 출력을 기록하고, 같은 산출물로 `SHA256SUMS`를 만든다.
2. 새 릴리스 디렉터리에 산출물을 스테이징하고 `sha256sum -c`로 검증한다. `index.html` 존재, 참조 자산 존재, 파일 권한과 상위 경로 탐색 권한을 확인한다.
3. 교체 **전에** 현재 링크를 저장한다. 롤백은 교체 후 `current`를 다시 읽어 추정하지 않고 이 저장값을 사용한다.

```bash
install -d -m 0750 "/home/ubuntu/deployments/from-iron-to-fame/backups/<release-id>"
readlink /home/ubuntu/deployments/from-iron-to-fame/current > "/home/ubuntu/deployments/from-iron-to-fame/backups/<release-id>/previous-target"
test -s "/home/ubuntu/deployments/from-iron-to-fame/backups/<release-id>/previous-target"
```

4. 같은 파일시스템에서 임시 링크를 만든 뒤 rename으로 원자 교체한다. `ln -sfn`처럼 기존 링크를 먼저 지우는 방식은 원자적이지 않으므로 쓰지 않는다.

```bash
cd /home/ubuntu/deployments/from-iron-to-fame
ln -s "releases/<release-id>" current.tmp
mv -T current.tmp current
readlink current
```

5. 교체 후 index, 참조 자산, 해시, admin API 설정, 다른 호스트의 smoke를 확인하고 최소 1개의 실제 사용자 흐름(새 커리어 시작 또는 저장 생성·불러오기)을 사람이 확인한다.
6. 실패하면 저장해 둔 `previous-target`이 실제 존재하는지 확인한 뒤 같은 방식으로 링크를 되돌리고 smoke를 다시 수행한다. 원인을 해결하기 전 반복 교체하지 않는다.
7. 새 릴리스가 승인될 때까지 이전 릴리스와 백업을 유지한다. 오래된 릴리스 정리는 별도 승인 없이 자동화하지 않는다.

## 자산·캐시 연속성

- Vite의 해시 파일명은 immutable이지만, 이전 `index.html`을 캐시한 브라우저는 교체 후 이전 해시 자산을 요청할 수 있다. 새 릴리스에 그 파일이 없으면 새 문서를 받을 때까지 404가 날 수 있다.
- 로컬 `dist/`에는 service worker가 없고 파일이 세 개뿐임을 확인했다. 원격 `dist/`의 전체 파일 목록은 이번에 확인하지 않았다. 그래도 브라우저·프록시 캐시 정책은 확인하지 않았으므로 Caddy 응답 헤더를 배포 전에 읽어 실제 캐시 동작을 확인한다.
- 이전 해시 자산이 필요한 전환에서는 이전 릴리스에서 참조하던 자산을 새 릴리스에 유지하거나, 짧은 404 가능성을 운영상 수용한다고 명시적으로 기록한다. 조용히 이전 파일을 지우지 않는다.
- 향후 코드가 동적 import 등으로 이전 해시 자산을 필요로 하게 되면, 참조되는 파일을 새 릴리스에 포함하거나 수용 여부를 배포 기록에 남긴다.

## 백업과 롤백

- 1회 이전 전 백업은 실제 기존 `dist`와 정확한 Caddyfile 사본이며, 전환 전에 아카이브 목록과 SHA-256을 검증한다.
- 릴리스마다 로컬에서 만든 `SHA256SUMS`를 보관하고 서버에서 검증한다.
- 롤백 트리거: Caddy 설정 검증 실패, reload 실패, fame smoke 실패, 다른 호스트 회귀, 자산 404·해시 불일치가 수용 범위를 넘는 경우.
- 설정 문제는 백업한 Caddyfile을 복원하고 validate·reload 후 fame과 다른 호스트를 확인한다.
- 애플리케이션 문제는 교체 전에 저장한 `previous-target`으로 링크를 되돌리고 smoke를 다시 확인한다. 교체 후 `current`를 다시 읽어 이전 값을 추정하지 않는다.
- 1회 이전 단계에서 실패하면 새 `current` 대신 기존 `dist`를 가리키도록 Caddyfile을 복원한다.
- 롤백 후에는 원인, 영향 범위, 확인한 명령과 결과를 기록하고, 수정과 재배포를 다시 승인받는다.

## 승인과 안전 경계

- 읽기 전용 조사는 프로젝트 `AGENTS.md`의 SSH 조건을 따른다. 초기 조사에서는 `oracle-elcherlab`로 OS·Caddy·배포 경로·HTTPS 응답을 확인했고 중단 세션 복구는 이전 로그로 수행했다. 후속 요청에서 로컬 테스트를 조건으로 Git 반영과 서버 배포를 승인받았다. 이번 배포 범위는 게임 dist 백업·스테이징·원자 교체와 해당 소스 fast-forward이며 공유 설정 변경·설치·서비스 재시작·reload는 포함하지 않는다.
- 서버 파일 쓰기, 디렉터리 생성, 권한 변경, 패키지 설치, 서비스 재시작·reload, Caddy 설정 변경, 배포는 각각 명시적 승인이 필요하다. 백업 승인은 설정 변경 승인이 아니고, 설정 변경 승인은 배포 승인이 아니다.
- CI에는 배포 job, SSH 키, 배포 자격 증명을 두지 않는다. 산출물 전송과 서버 반영은 승인된 사람이 수행한다.
- 파괴적인 자동 배포 스크립트를 만들지 않는다. 이 문서의 명령은 예시이며 사람이 범위를 확인하고 실행한다.
- 비밀번호, 토큰, 키, 환경 변수 값, 개인키, 다른 사이트의 비공개 설정을 저장소·KB·보고에 남기지 않는다. Caddyfile 백업은 서버에만 둔다.
- 공유 Caddy 설정을 바꾸면 다른 호스트가 영향을 받을 수 있으므로, 검증과 reload, 다른 호스트 smoke를 생략하지 않는다.
- 이 런북은 상시 배포 권한을 부여하지 않는다. 예외적 수정도 범위를 정해 승인받으면 가능하며, 금지된 작업으로 일반화하지 않는다.

## 심볼릭 링크 이전 배포 체크리스트 (미실행)

- [ ] 기준 커밋과 실제 `npm run check` 통과 출력 기록
- [ ] 같은 커밋의 `dist/`와 로컬 `SHA256SUMS` 생성
- [ ] 기존 `dist`와 Caddyfile 백업, 아카이브 목록·SHA-256 검증
- [ ] 새 릴리스 스테이징, `sha256sum -c`, 파일 존재·권한·경로 탐색 확인
- [ ] 교체 전 `previous-target` 저장
- [ ] Caddyfile diff가 fame 블록의 루트로 한정됨, `caddy validate` 통과
- [ ] reload 승인과 다른 호스트 기대 상태 기록
- [ ] fame index·자산 200, 로컬 해시 일치, 실제 사용자 흐름 smoke
- [ ] 롤백에 사용할 저장값과 이전 릴리스 존재 확인
- [ ] 증거에 비밀 값이 없고, HTTP 200만으로 플레이를 주장하지 않음
