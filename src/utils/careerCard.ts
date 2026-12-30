import { careerTotals, majorTitleCount, type Game, type StatKey } from '../engine/game';
import { getRankAsset } from '../adapters/assetRegistry';
import { calculateCareerScore } from '../adapters/leaderboard';

const CORE_STATS: [StatKey, string][] = [
  ['physical', '피지컬'],
  ['combat', '교전'],
  ['macro', '운영'],
  ['judgement', '판단'],
  ['teamwork', '팀워크'],
  ['mental', '멘탈'],
];

const drawText = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max = 480) => {
  const words = [...text];
  let line = '';
  let offset = 0;
  for (const char of words) {
    if (ctx.measureText(line + char).width > max && line) {
      ctx.fillText(line, x, y + offset);
      line = char;
      offset += 28;
    } else line += char;
  }
  if (line) ctx.fillText(line, x, y + offset);
  return offset + 28;
};

export function saveCareerCard(game: Game) {
  const totals = careerTotals(game);
  const rankAsset = getRankAsset(game.rank);
  const score = calculateCareerScore(game);
  const majorTitles = majorTitleCount(game);
  const ovr = Math.round(
    Object.values(game.stats).reduce((sum, v) => sum + v, 0) / Object.values(game.stats).length,
  );

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, 1200, 630);
  bg.addColorStop(0, '#090e1f');
  bg.addColorStop(0.55, '#152344');
  bg.addColorStop(1, '#2d1c32');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle top-right tier accent glow
  const glow = ctx.createRadialGradient(1040, 110, 20, 1040, 110, 340);
  glow.addColorStop(0, `${rankAsset.accentColor}44`);
  glow.addColorStop(1, 'rgba(9, 14, 31, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1200, 630);

  // Outer card frame + tier accent bar
  ctx.strokeStyle = 'rgba(244,189,85,.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, 1148, 578);
  ctx.fillStyle = rankAsset.accentColor;
  ctx.fillRect(26, 26, 10, 578);

  // Header
  ctx.font = '700 19px sans-serif';
  ctx.fillStyle = '#f4bd55';
  ctx.fillText('FROM IRON TO FAME · LUMIA ESPORTS CAREER CARD', 72, 76);

  ctx.font = '700 58px sans-serif';
  ctx.fillStyle = '#f6f8ff';
  ctx.fillText(game.name, 72, 146);

  ctx.font = '700 26px sans-serif';
  ctx.fillStyle = rankAsset.accentColor;
  ctx.fillText(`${game.rank} · ${game.rp.toLocaleString()} RP · ${game.careerLeague}`, 74, 188);

  // OVR & Career Score badge (top-right)
  ctx.fillStyle = 'rgba(12, 18, 35, 0.85)';
  ctx.fillRect(880, 58, 256, 126);
  ctx.strokeStyle = rankAsset.accentColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(880, 58, 256, 126);

  ctx.fillStyle = '#9eabca';
  ctx.font = '700 16px sans-serif';
  ctx.fillText('OVERALL', 904, 88);
  ctx.fillText('CAREER PTS', 1018, 88);
  ctx.fillStyle = '#f4bd55';
  ctx.font = '700 52px sans-serif';
  ctx.fillText(String(ovr), 902, 148);
  ctx.fillStyle = '#eef1ff';
  ctx.font = '700 28px sans-serif';
  ctx.fillText(score.toLocaleString(), 1018, 142);

  // Left card: Profile & 6 Core Stats bar chart
  ctx.fillStyle = 'rgba(12, 18, 35, 0.78)';
  ctx.fillRect(72, 224, 520, 294);
  ctx.strokeStyle = 'rgba(174, 185, 220, 0.22)';
  ctx.lineWidth = 1;
  ctx.strokeRect(72, 224, 520, 294);

  ctx.fillStyle = '#f4bd55';
  ctx.font = '700 18px sans-serif';
  ctx.fillText('선수 프로필 & 핵심 능력치', 98, 258);

  ctx.font = '700 26px sans-serif';
  ctx.fillStyle = '#f2f5ff';
  ctx.fillText(`${game.role ?? '기존 커리어'}  |  ${totals.representative}`, 98, 298);

  ctx.font = '500 19px sans-serif';
  ctx.fillStyle = '#cad3eb';
  ctx.fillText(
    `숙련도 ${game.mastery[totals.representative] ?? 0}  ·  ${game.retired ? '은퇴 S' + game.retirementSeason : '현역 S' + game.season}  ·  소속 ${game.teamName ?? '무소속'}`,
    98,
    330,
  );

  // 2-column mini stat bars
  CORE_STATS.forEach(([key, label], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = 98 + col * 242;
    const sy = 368 + row * 48;
    const val = game.stats[key];
    ctx.font = '600 17px sans-serif';
    ctx.fillStyle = '#aeb9dc';
    ctx.fillText(label, sx, sy);
    ctx.fillStyle = '#eef1ff';
    ctx.fillText(String(val), sx + 188, sy);

    ctx.fillStyle = '#1d2744';
    ctx.fillRect(sx, sy + 10, 214, 10);
    ctx.fillStyle = val >= 80 ? '#f4bd55' : val >= 60 ? '#62d9a8' : '#ff765d';
    ctx.fillRect(sx, sy + 10, Math.round((214 * Math.min(100, val)) / 100), 10);
  });

  // Right card: Achievements & Honors
  ctx.fillStyle = 'rgba(12, 18, 35, 0.78)';
  ctx.fillRect(620, 224, 516, 294);
  ctx.strokeStyle = 'rgba(174, 185, 220, 0.22)';
  ctx.strokeRect(620, 224, 516, 294);

  ctx.fillStyle = '#f4bd55';
  ctx.font = '700 18px sans-serif';
  ctx.fillText('통산 성취 & 명예의 전당', 648, 258);

  ctx.font = '500 20px sans-serif';
  ctx.fillStyle = '#e2e8fa';
  let y = 298;
  y += drawText(
    ctx,
    `• 통산 대회 ${totals.events}회 · 우승 ${totals.wins}회 · 포디움 ${totals.podiums}회`,
    648,
    y,
    460,
  );
  y += drawText(ctx, `• 메이저 트로피 ${majorTitles}개 · 인지도 ${game.fame}/100`, 648, y, 460);
  y += drawText(ctx, `• 팀 이력: ${game.teamHistory.join(' → ') || '무소속'}`, 648, y, 460);
  drawText(
    ctx,
    game.awards[0] ? `• 대표 수상: ${game.awards[0]}` : '• 아직 개인 수상 기록 없음',
    648,
    y,
    460,
  );

  // Hall of Fame badges strip
  const honors = game.hallOfFameHonors.length ? game.hallOfFameHonors : ['도전 중'];
  honors.slice(0, 3).forEach((honor, idx) => {
    const bx = 648 + idx * 144;
    const by = 458;
    const isEarned = game.hallOfFameHonors.includes(honor as Game['hallOfFameHonors'][number]);
    ctx.fillStyle = isEarned ? 'rgba(244, 189, 85, 0.2)' : 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(bx, by, 132, 36);
    ctx.strokeStyle = isEarned ? '#f4bd55' : '#3a476e';
    ctx.strokeRect(bx, by, 132, 36);
    ctx.fillStyle = isEarned ? '#f4bd55' : '#9aa9cb';
    ctx.font = '700 16px sans-serif';
    ctx.fillText(isEarned ? `★ ${honor}` : honor, bx + 16, by + 24);
  });

  // Footer
  ctx.font = '500 16px sans-serif';
  ctx.fillStyle = '#9aa9cb';
  ctx.fillText('비공식 팬게임 커리어 기록 · 실제 이터널 리턴 선수·대회 기록과 무관합니다.', 72, 566);
  ctx.font = '700 20px sans-serif';
  ctx.fillStyle = '#f4bd55';
  ctx.fillText('광물에서 명전까지', 964, 566);

  const link = document.createElement('a');
  link.download = `${game.name}-커리어-카드.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function formatCareerShareText(game: Game): string {
  const totals = careerTotals(game);
  const lines = [
    `[광물에서 명전까지] ${game.name} (${game.rank} · ${game.rp.toLocaleString()} RP)`,
    `${game.retired ? `은퇴 S${game.retirementSeason}` : `현역 S${game.season}`} · ${game.role ?? '기존 커리어'} | 대표 실험체 ${totals.representative} (숙련도 ${game.mastery[totals.representative] ?? 0})`,
    `소속: ${game.teamName ?? '무소속'} · 인지도 ${game.fame ?? 0}/100 · 트로피 ${game.trophies}개`,
    `통산 대회 ${totals.events}회 (우승 ${totals.wins}회 · 포디움 ${totals.podiums}회)${game.hallOfFame ? ' · 명예의 전당 헌액' : ''}`,
  ];
  if (game.awards.length > 0) lines.push(`대표 수상: ${game.awards[0]}`);
  return lines.join('\n');
}

export async function copyCareerShareText(game: Game): Promise<boolean> {
  const text = formatCareerShareText(game);
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy for sandboxed iframes
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    area.style.pointerEvents = 'none';
    document.body.appendChild(area);
    area.select();
    const ok = typeof document.execCommand === 'function' && document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}
