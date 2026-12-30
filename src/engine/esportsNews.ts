import { rankFor, rankLabel } from './rank';
import { canReceiveHallHonor, roleForExperiment, type Game } from './game';

export type EsportsNewsTag = '속보' | '메타' | '대회' | '커리어';
export type EsportsNewsTone = 'highlight' | 'positive' | 'neutral' | 'warning';

export type EsportsNewsItem = {
  id: string;
  tag: EsportsNewsTag;
  headline: string;
  detail: string;
  tone: EsportsNewsTone;
};

export function generateEsportsNews(game: Game): EsportsNewsItem[] {
  const items: EsportsNewsItem[] = [];
  const latestComp = game.competitionHistory[0];
  const currentRank = rankFor(game.rp);
  const currentLabel = rankLabel(game.rp);

  if (canReceiveHallHonor(game, '히어로즈') || canReceiveHallHonor(game, '스타즈')) {
    items.push({
      id: 'news-hof',
      tag: '속보',
      headline: `${game.name}, 이스포츠 명예의 전당 선정 유력 후보로 부상`,
      detail: '기록·명전 탭에서 스타즈·히어로즈 공식 심사를 진행할 수 있습니다.',
      tone: 'highlight',
    });
  } else if (latestComp && latestComp.season === game.season - 1 && latestComp.place === 1) {
    items.push({
      id: 'news-title',
      tag: '대회',
      headline: `${game.name}, S${latestComp.season} ${latestComp.kind} 정상 등극`,
      detail: `${game.teamName ?? '솔로 스쿼드'} 소속으로 우승 트로피를 들어 올리며 인지도 ${game.fame}에 도달했습니다.`,
      tone: 'highlight',
    });
  } else if (game.lastSeasonSummary) {
    const delta = game.lastSeasonSummary.rpAfter - game.lastSeasonSummary.rpBefore;
    if (delta >= 600) {
      items.push({
        id: 'news-surge',
        tag: '속보',
        headline: `${game.name}, S${game.lastSeasonSummary.season} 폭풍 상승 (+${delta} RP)`,
        detail: `${currentLabel} 구간에 안착하며 루미아 섬 상위권 스카우터들의 주목을 받고 있습니다.`,
        tone: 'positive',
      });
    } else if (delta <= -250) {
      items.push({
        id: 'news-slump',
        tag: '커리어',
        headline: `${game.name}, S${game.lastSeasonSummary.season} 부진 딛고 반등 모색`,
        detail: `순변동 ${delta} RP 기록. 휴식·리플레이 분석 또는 메타 실험체 보강이 효과적입니다.`,
        tone: 'warning',
      });
    }
  }

  const mainRole = game.role ?? roleForExperiment(game.main);
  const metaFit = Boolean(mainRole && game.seasonMeta.strongRoles.includes(mainRole));
  items.push({
    id: 'news-meta',
    tag: '메타',
    headline: `S${game.season} 패치노트: 「${game.seasonMeta.name}」 강세`,
    detail: metaFit
      ? `강세 역할군(${game.seasonMeta.strongRoles.join('·')})이 주력 ${game.main}과 일치해 대회 +5 보정을 받습니다.`
      : `강세 역할군은 ${game.seasonMeta.strongRoles.join('·')}입니다. 팀·로스터에서 보조 실험체를 맞추면 유리합니다.`,
    tone: metaFit ? 'positive' : 'neutral',
  });

  if (game.scoutOffers.length > 0) {
    const topOffer = game.scoutOffers[0];
    items.push({
      id: 'news-scout',
      tag: '커리어',
      headline: `이적 시장: ${topOffer.team} 등 ${game.scoutOffers.length}개 팀 영입 제안 도착`,
      detail: `${topOffer.league} 무대 · 급여 ${topOffer.salary.toLocaleString()} C 조건을 팀·로스터에서 비교해 보세요.`,
      tone: 'highlight',
    });
  } else if (currentRank === '이터니티' || currentRank === '데미갓') {
    items.push({
      id: 'news-tier',
      tag: '커리어',
      headline: `${currentLabel} 최상위권 유지 · 공식 무대 중심에 서다`,
      detail: `${game.teamName ? `${game.teamName} (${game.careerLeague})` : '무소속'}으로 통산 트로피 ${game.trophies}개를 기록 중입니다.`,
      tone: 'positive',
    });
  } else if (items.length < 2) {
    items.push({
      id: 'news-rookie',
      tag: '커리어',
      headline: `루키 ${game.name}, ${game.main} 원챔 신화를 향해 출발`,
      detail: `현재 ${currentLabel} (${game.rp.toLocaleString()} RP). 미스릴 7,600 RP 달성 시 대통령배 KeG 무대가 열립니다.`,
      tone: 'neutral',
    });
  }

  return items.slice(0, 3);
}
