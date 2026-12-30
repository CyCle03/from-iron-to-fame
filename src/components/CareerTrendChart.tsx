import type { Match } from '../engine/game';

type CareerTrendChartProps = {
  matches: Match[];
  limit?: number;
};

export function CareerTrendChart({ matches, limit = 20 }: CareerTrendChartProps) {
  const slice = matches.slice(0, limit).reverse();
  if (slice.length < 2) return null;

  const points = slice.reduce<{ index: number; delta: number; rp: number; place: number; name: string }[]>(
    (acc, match, index) => {
      const prev = acc.length > 0 ? acc[acc.length - 1].delta : 0;
      acc.push({ index, delta: prev + match.rp, rp: match.rp, place: match.place, name: match.name });
      return acc;
    },
    [],
  );

  const values = [0, ...points.map((point) => point.delta)];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(10, max - min);

  const width = 460;
  const height = 132;
  const padX = 16;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const toX = (i: number) => padX + (i / Math.max(1, points.length - 1)) * innerW;
  const toY = (v: number) => padY + innerH - ((v - min) / range) * innerH;

  const zeroY = toY(0);
  const linePath = points
    .map(
      (point, index) => `${index === 0 ? 'M' : 'L'} ${toX(index).toFixed(1)} ${toY(point.delta).toFixed(1)}`,
    )
    .join(' ');
  const areaPath = `${linePath} L ${toX(points.length - 1).toFixed(1)} ${zeroY.toFixed(1)} L ${toX(0).toFixed(1)} ${zeroY.toFixed(1)} Z`;

  const net = points[points.length - 1].delta;
  const strokeColor = net >= 0 ? '#62d9a8' : '#ff765d';
  const fillColor = net >= 0 ? 'rgba(98, 217, 168, 0.16)' : 'rgba(255, 118, 93, 0.16)';

  return (
    <div className="trend-chart-card">
      <div className="trend-chart-head">
        <div>
          <p className="eyebrow">RP MOMENTUM · LAST {points.length} GAMES</p>
          <h3>최근 {points.length}경기 누적 RP 추이</h3>
        </div>
        <b className={net >= 0 ? 'up' : 'down'}>
          {net >= 0 ? '+' : ''}
          {net} RP
        </b>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="trend-chart-svg"
        role="img"
        aria-label={`최근 ${points.length}경기 누적 RP 변동 추이: 순변동 ${net >= 0 ? '+' : ''}${net} RP`}
      >
        <line
          x1={padX}
          y1={zeroY}
          x2={width - padX}
          y2={zeroY}
          stroke="rgba(174, 185, 220, 0.25)"
          strokeDasharray="4 4"
        />
        <path d={areaPath} fill={fillColor} />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((point, index) => (
          <circle
            key={index}
            cx={toX(index)}
            cy={toY(point.delta)}
            r={point.place === 1 ? 4.2 : 2.6}
            fill={point.place === 1 ? '#f4bd55' : strokeColor}
          >
            <title>{`${index + 1}경기 · ${point.name} #${point.place} (${point.rp >= 0 ? '+' : ''}${point.rp} RP)`}</title>
          </circle>
        ))}
      </svg>
      <div className="trend-chart-legend">
        <span>최저 {min >= 0 ? `+${min}` : min} RP</span>
        <span>● 황금 점 = 우승 (#1)</span>
        <span>최고 {max >= 0 ? `+${max}` : max} RP</span>
      </div>
    </div>
  );
}
