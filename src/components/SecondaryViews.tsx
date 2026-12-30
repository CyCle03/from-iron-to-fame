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
    <section className="panel">
      <h2>공식 대회 규칙 · 2026 확인</h2>
      <p>
        <b>마스터즈 S11~12:</b> 시즌당 3개 페이즈, 서킷 포인트 상위 7팀 + LCQ 1팀이 8팀 시즌 파이널에
        진출합니다. KEL 출전 선수는 참가할 수 없습니다.
      </p>
      <p>
        <b>랭크 3인 스쿼드:</b> 랭크 집중 일정 한 번은 8판을 진행합니다. 매 판 시작 시 현재 RP 구간의 1/3인
        파티 입장료를 차감하고, 순위·처치·생존 기반 게임용 점수를 더한 순 RP를 기록합니다.
      </p>
      <p>
        <b>2026 KEL:</b> 16개 지역 대표팀이 오프닝 위크, 서킷 1~4, 미드시즌 컵, 내셔널 챔피언십을 치릅니다.
        2-PICK-CAP은 KEL 결승에만 적용하며, 한 팀이 한 실험체를 최대 두 번 선택하는 규칙입니다. 마스터즈는
        같은 라운드의 전체 선택 수에 따라 다음 라운드부터 모든 팀에 밴이 적용되는 3픽밴입니다.
      </p>
      <p>
        <b>순차 체크포인트:</b> 4R까지 비활성, 5R 상위 2팀→6R 3팀→7R 5팀→8R 7팀→9R 전 팀 순으로 부여되며,
        체크포인트 보유 팀이 최종 생존하면 우승합니다.
      </p>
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
  );
}
