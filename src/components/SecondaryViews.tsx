import { STAT_LABELS } from '../constants/ui';
import {
  buyEquipment,
  buyTrainingCamp,
  equipmentCatalog,
  SEASON_CAMP_LIMIT,
  seasonCampPurchases,
  trainingCampCatalog,
  type Game,
  type StatKey,
} from '../engine/game';

type GameViewProps = { game: Game; onChange: (game: Game) => void };

export function EquipmentShop({ game, onChange }: GameViewProps) {
  const remainingCampSlots = Math.max(0, SEASON_CAMP_LIMIT - seasonCampPurchases(game));

  return (
    <div className="growth-shop">
      <section className="shop panel">
        <h2>커리어 장비 상점</h2>
        <p>
          커리어 크레딧은 이 팬게임의 창작 재화입니다. 랭크 경기로 얻고, 구매한 장비는 영구 능력치 보너스를
          제공합니다.
        </p>
        <div className="shop-grid">
          {equipmentCatalog.map((item) => {
            const owned = game.equipment.includes(item.id);
            return (
              <article key={item.id}>
                <p className="eyebrow">
                  {STAT_LABELS[item.stat]} +{item.amount}
                </p>
                <h3>{item.name}</h3>
                <p>{item.desc}</p>
                <b>{item.cost.toLocaleString()} C</b>
                <button
                  disabled={owned || game.credits < item.cost}
                  onClick={() => onChange(buyEquipment(game, item.id))}
                >
                  {owned ? '장착 완료' : game.credits < item.cost ? '크레딧 부족' : '구매·장착'}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section id="special-camp" className="shop panel">
        <p className="eyebrow">SEASON TRAINING CAMP</p>
        <h2>프리시즌 특별 캠프</h2>
        <p>
          여유 크레딧을 투자해 시즌당 최대 {SEASON_CAMP_LIMIT}회까지 집중 훈련을 받을 수 있습니다. (남은 기회{' '}
          {remainingCampSlots}/{SEASON_CAMP_LIMIT}회)
        </p>
        <div className="shop-grid">
          {trainingCampCatalog.map((camp) => {
            const effects = [
              ...Object.entries(camp.statGains).map(
                ([key, value]) => `${STAT_LABELS[key as StatKey]} +${value}`,
              ),
              camp.masteryGain ? `주력 숙련도 +${camp.masteryGain}` : null,
            ]
              .filter(Boolean)
              .join(' · ');
            const disabled = game.credits < camp.cost || remainingCampSlots <= 0;
            return (
              <article key={camp.id}>
                <p className="eyebrow">{effects}</p>
                <h3>{camp.name}</h3>
                <p>{camp.desc}</p>
                <b>{camp.cost.toLocaleString()} C</b>
                <button disabled={disabled} onClick={() => onChange(buyTrainingCamp(game, camp.id))}>
                  {remainingCampSlots <= 0
                    ? '이번 시즌 한도 소진'
                    : game.credits < camp.cost
                      ? '크레딧 부족'
                      : '캠프 참가'}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function GameGuide() {
  return (
    <div className="game-guide">
      <section className="panel">
        <p className="eyebrow">CAREER ROADMAP</p>
        <h2>광물에서 명전까지 성장 로드맵</h2>
        <div className="guide-roadmap">
          <article>
            <span>STEP 1</span>
            <h3>랭크 입문 & 육성</h3>
            <p>12주 시즌 계획을 선택해 랭크·훈련·회복을 자동 배분하고 RP와 기본 능력치를 끌어올립니다.</p>
          </article>
          <article>
            <span>STEP 2</span>
            <h3>미스릴 · 대통령배 KeG</h3>
            <p>7,600 RP 달성 시 전국 아마추어 대회에 자동 출전해 인지도를 쌓고 팀 합류 기반을 만듭니다.</p>
          </article>
          <article>
            <span>STEP 3</span>
            <h3>데미갓 · 마스터즈</h3>
            <p>
              팀 합류 후 48팀 마스터즈 3개 페이즈에서 CP를 누적해 상위 7팀 직행 또는 LCQ로 파이널에
              도전합니다.
            </p>
          </article>
          <article>
            <span>STEP 4</span>
            <h3>KEL & 슈퍼 마스터즈</h3>
            <p>
              최근 결승 TOP3·인지도 50·CP 400 조건을 달성하면 최상위 4인 로스터 리그 KEL과 통합 최강전에
              진출합니다.
            </p>
          </article>
          <article>
            <span>STEP 5</span>
            <h3>명예의 전당 헌액</h3>
            <p>
              스타즈(팬 투표), 히어로즈(메이저 3회 우승), 아너스(은퇴 후 영구 헌액)의 세 부문에 도전하세요.
            </p>
          </article>
        </div>
      </section>

      <section className="panel">
        <p className="eyebrow">ESPORTS RULES · 2026</p>
        <h2>공식 대회 규칙 비교</h2>
        <table className="guide-table">
          <thead>
            <tr>
              <th>무대</th>
              <th>참가 기준</th>
              <th>로스터</th>
              <th>밴픽 · 특수 규칙</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td data-label="무대">
                <b>대통령배 KeG</b>
              </td>
              <td data-label="참가 기준">미스릴 (7,600 RP+)</td>
              <td data-label="로스터">3인 스쿼드</td>
              <td data-label="밴픽 · 특수 규칙">지역대표선발전 → 전국결선 자동 진행</td>
            </tr>
            <tr>
              <td data-label="무대">
                <b>마스터즈 S11~12</b>
              </td>
              <td data-label="참가 기준">데미갓 (8,400 RP+) · 소속 팀</td>
              <td data-label="로스터">3인 주전</td>
              <td data-label="밴픽 · 특수 규칙">로비 전체 3-PICK-BAN · 상위 7팀 + LCQ 1팀 파이널</td>
            </tr>
            <tr>
              <td data-label="무대">
                <b>2026 KEL</b>
              </td>
              <td data-label="참가 기준">인지도 50 · CP 400 · 최근 결승 TOP3</td>
              <td data-label="로스터">4인 로스터</td>
              <td data-label="밴픽 · 특수 규칙">팀별 2-PICK-CAP · 5R~9R 순차 체크포인트 우승</td>
            </tr>
            <tr>
              <td data-label="무대">
                <b>슈퍼 마스터즈</b>
              </td>
              <td data-label="참가 기준">마스터즈/KEL 통합 시즌</td>
              <td data-label="로스터">데일리 4인</td>
              <td data-label="밴픽 · 특수 규칙">3-PICK-BAN + 위너스 밴 / 리더스 밴 · 16팀 파이널</td>
            </tr>
          </tbody>
        </table>
        <p>
          <b>랭크 3인 스쿼드:</b> 랭크 집중 일정 한 번은 8판을 진행합니다. 매 판 시작 시 현재 RP 구간의 1/3인
          파티 입장료를 차감하고, 순위·처치·생존 기반 게임용 점수를 더한 순 RP를 기록합니다.
        </p>
        <p>
          <b>순차 체크포인트:</b> 4R까지 비활성, 5R 상위 2팀→6R 3팀→7R 5팀→8R 7팀→9R 전 팀 순으로 부여되며,
          체크포인트 보유 팀이 최종 생존하면 우승합니다.
        </p>
      </section>

      <section className="panel">
        <p className="eyebrow">CONTROLS & PORTAL</p>
        <h2>조작 단축키 · 저장 · 고지</h2>
        <div className="shortcut-grid">
          <span>
            <kbd>1</kbd> ~ <kbd>5</kbd>
            <small>주요 탭 즉시 전환</small>
          </span>
          <span>
            <kbd>←</kbd> <kbd>→</kbd>
            <small>시즌 결산 단계 이동</small>
          </span>
          <span>
            <kbd>Esc</kbd>
            <small>열린 모달 닫기</small>
          </span>
          <span>
            <kbd>더보기</kbd>
            <small>효과음 볼륨 · 알림 기록 · JSON 백업</small>
          </span>
        </div>
        <p className="official-note">
          랭크 입장료 출처: 이터널 리턴 고객지원 ‘랭크 운영 방식 및 입장료’(2026-08-19). 티어별 상위 랭크 컷은
          커리어 시뮬레이션용으로 설정했습니다.
        </p>
        <p className="official-note">
          출처: 이터널 리턴 공식 시즌 11 이스포츠 개편 및 2026 KEL 운영 안내. 구현 결과는 게임용
          시뮬레이션입니다.
        </p>
        <p className="official-note">
          비공식 팬 게임 고지: 이 게임은 이터널 리턴 IP를 활용한 크리에이터 창작 팬 시뮬레이션이며, 님블뉴런의
          공식 콘텐츠가 아닙니다. 등장하는 팀명·선수명·대회 기록은 모두 가상의 시뮬레이션 데이터입니다.
        </p>
      </section>
    </div>
  );
}
