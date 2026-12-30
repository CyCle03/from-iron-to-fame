import { resolveSeasonTurningPoint, type Game, type SeasonTurningPoint } from '../engine/game';

type Props = { game: Game; onChange: (game: Game) => void };

function buildChoices(game: Game): {
  id: SeasonTurningPoint;
  title: string;
  detail: string;
  outcome: string;
}[] {
  const alt = game.experimentPool.find((experiment) => experiment !== game.main) ?? game.main;
  const metaMismatch = !game.seasonMeta.strongRoles.includes(game.role);
  const lowMorale = game.morale < 50;

  return [
    {
      id: 'pool',
      title: metaMismatch ? '메타 적응형 서브 픽 다듬기' : '밴픽 대응 폭 넓히기',
      detail: metaMismatch
        ? `이번 시즌 강세 역할(${game.seasonMeta.strongRoles.join('·')})에 대비해 ${alt} 숙련도를 끌어올립니다.`
        : `보조 실험체(${alt})를 집중 분석해 다전제 밴픽 대응 폭을 넓힙니다.`,
      outcome: `${alt} 숙련도 +7 · 적응력 +2`,
    },
    {
      id: 'team',
      title: game.teamName ? `${game.teamName} 스쿼드 호흡 맞추기` : '스쿼드 교전 콜 다지기',
      detail: game.teamName
        ? '주전 로스터와 오더 타이밍을 맞춰 공식 대회 팀 합을 끌어올립니다.'
        : '랭크 스쿼드 합류에 대비해 교전 진입 콜과 포지셔닝을 맞춥니다.',
      outcome: '팀워크 +4 · 멘탈 +3 · 주전 폼 +4',
    },
    {
      id: 'analysis',
      title: lowMorale ? '멘탈 리셋 및 실수 복기' : '패배 로그 분석하기',
      detail: lowMorale
        ? '연패 구간의 조급함을 털어내고 안전 구역 전환 기준을 재정립합니다.'
        : '안전 구역 전환과 교전 진입 판단 로그를 다시 점검합니다.',
      outcome: '운영 +3 · 판단 +3 · 멘탈 +1',
    },
  ];
}

export function SeasonTurningPoint({ game, onChange }: Props) {
  if (!game.turningPointAvailable) return null;
  const choices = buildChoices(game);
  return (
    <section id="season-turning-point" className="turning-point panel" aria-labelledby="turning-point-title">
      <div>
        <p className="eyebrow">SEASON TURNING POINT</p>
        <h2 id="turning-point-title">다음 시즌 전, 무엇을 우선할까요?</h2>
        <p>한 가지만 선택하세요. 선택 결과는 즉시 적용되며 이번 시즌에는 바꿀 수 없습니다.</p>
      </div>
      <div className="turning-point-choices">
        {choices.map((choice) => (
          <button key={choice.id} onClick={() => onChange(resolveSeasonTurningPoint(game, choice.id))}>
            <b>{choice.title}</b>
            <small>{choice.detail}</small>
            <em>{choice.outcome}</em>
          </button>
        ))}
      </div>
    </section>
  );
}
