import { useState } from 'react';
import type { Game } from '../engine/game';
import { evaluateMilestones, type MilestoneCategory } from '../engine/milestones';

type FilterKey = 'all' | 'unlocked' | MilestoneCategory;

const FILTER_LABELS: [FilterKey, string][] = [
  ['all', '전체'],
  ['unlocked', '달성만'],
  ['rank', '랭크'],
  ['competition', '대회'],
  ['growth', '성장'],
  ['legacy', '명예'],
];

export function MilestoneShelf({ game }: { game: Game }) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const summary = evaluateMilestones(game);
  const visible = summary.items.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'unlocked') return item.unlocked;
    return item.category === filter;
  });

  return (
    <section className="panel milestone-shelf" aria-labelledby="milestone-shelf-title">
      <div className="milestone-head">
        <div>
          <p className="eyebrow">CAREER MILESTONES & TROPHY CASE</p>
          <h2 id="milestone-shelf-title">
            커리어 업적 진열장 ({summary.unlockedCount}/{summary.totalCount})
          </h2>
        </div>
        <b className="milestone-percent">{summary.percent}%</b>
      </div>

      <div
        className="milestone-bar"
        role="progressbar"
        aria-valuenow={summary.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="커리어 업적 달성률"
      >
        <i style={{ width: `${summary.percent}%` }} />
      </div>

      <div className="filter-chips" role="group" aria-label="업적 카테고리 필터">
        {FILTER_LABELS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={filter === key ? 'filter-chip active' : 'filter-chip'}
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length > 0 ? (
        <div className="milestone-grid">
          {visible.map((item) => (
            <article
              key={item.id}
              className={`milestone-card tier-${item.tier}${item.unlocked ? ' unlocked' : ' locked'}`}
            >
              <div className="milestone-card-top">
                <span className="milestone-icon" aria-hidden="true">
                  {item.icon}
                </span>
                <em className={item.unlocked ? 'milestone-state done' : 'milestone-state'}>
                  {item.unlocked ? '달성 ✓' : '미달성'}
                </em>
              </div>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <small>{item.progressText}</small>
            </article>
          ))}
        </div>
      ) : (
        <p className="official-note">아직 달성한 업적이 없습니다. 랭크와 대회를 진행해 배지를 모아보세요.</p>
      )}
    </section>
  );
}
