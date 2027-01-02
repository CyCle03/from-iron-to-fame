import { roleForExperiment, type Game } from '../engine/game';
import { evaluatePatchNotes, evaluatePoolFlexibility } from '../engine/playerInsights';
import { getExperimentAsset } from '../adapters/assetRegistry';
import { RoleIcon } from './GameBadges';

type ExperimentPoolOverviewProps = {
  game: Game;
  onManagePool?: () => void;
};

export function ExperimentPoolOverview({ game, onManagePool }: ExperimentPoolOverviewProps) {
  const patch = evaluatePatchNotes(game);
  const flexibility = evaluatePoolFlexibility(game);
  const pool = game.experimentPool ?? [game.main];
  const uniqueRoles = new Set(pool.map((name) => roleForExperiment(name)).filter(Boolean)).size;

  return (
    <section className="panel pool-overview" aria-labelledby="pool-overview-title">
      <div className="pool-overview-head">
        <div>
          <p className="eyebrow">EXPERIMENT POOL</p>
          <h2 id="pool-overview-title">내 실험체 폭 ({pool.length}명)</h2>
        </div>
        <div className="pool-overview-meta">
          <span className="patch-fit-pill">
            메타 적합 {patch.poolFitCount}/{patch.poolTotal}
          </span>
          <span className="pool-role-pill">{uniqueRoles}역할 커버</span>
          {onManagePool && (
            <button type="button" className="subtle-btn" onClick={onManagePool}>
              풀 관리 →
            </button>
          )}
        </div>
      </div>

      <div className="pool-overview-grid">
        {pool.map((name, index) => {
          const role = roleForExperiment(name);
          const mastery = game.mastery[name] ?? 0;
          const metaFit = Boolean(role && game.seasonMeta.strongRoles.includes(role));
          const asset = getExperimentAsset(name, role);
          return (
            <article key={name} className={index === 0 ? 'pool-slot is-main' : 'pool-slot'}>
              <div className="pool-slot-top">
                <div
                  className="experiment-avatar"
                  style={{ borderColor: asset.accentColor }}
                  aria-hidden="true"
                >
                  {asset.imageUrl ? (
                    <img src={asset.imageUrl} alt="" />
                  ) : (
                    <span style={{ color: asset.accentColor }}>{asset.monogram}</span>
                  )}
                  <i className="avatar-role-badge">
                    <RoleIcon role={role} size={12} />
                  </i>
                </div>
                <div className="pool-slot-info">
                  <span className="pool-slot-badges">
                    <small className={index === 0 ? 'slot-kind main' : 'slot-kind'}>
                      {index === 0 ? '주력' : `보조 ${index}`}
                    </small>
                    {metaFit && <em className="meta-fit-badge">메타 +5</em>}
                  </span>
                  <b>{name}</b>
                  <small>{role ?? '미분류'}</small>
                </div>
              </div>
              <div className="pool-mastery-bar">
                <span>
                  <small>숙련도</small>
                  <b>{mastery}</b>
                </span>
                <i role="progressbar" aria-valuenow={mastery} aria-valuemin={0} aria-valuemax={100}>
                  <i style={{ width: `${mastery}%` }} />
                </i>
              </div>
            </article>
          );
        })}
      </div>

      {flexibility.status !== 'standard' && (
        <p className={flexibility.status === 'overloaded' ? 'form-error' : 'official-note'}>
          <b>{flexibility.label}</b> · {flexibility.detail}
        </p>
      )}
    </section>
  );
}
