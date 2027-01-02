import type { Game } from '../engine/game';
import { hasUnlockedCompetitions } from '../engine/careerRules';
import { evaluateSquadSynergy } from '../engine/squadSynergy';
import { getExperimentAsset } from '../adapters/assetRegistry';
import { RoleIcon } from './GameBadges';

type SquadSynergyHudProps = {
  game: Game;
  onGoTeam?: () => void;
};

export function SquadSynergyHud({ game, onGoTeam }: SquadSynergyHudProps) {
  const synergy = evaluateSquadSynergy(game);
  const competitionsUnlocked = hasUnlockedCompetitions(game);

  if (!game.teamName) {
    const player = synergy.members[0];
    const asset = getExperimentAsset(game.main, game.role);
    return (
      <section className="panel synergy-hud is-solo" aria-labelledby="squad-synergy-title">
        <div className="synergy-hud-head">
          <div>
            <p className="eyebrow">SOLO PLAYER STATUS</p>
            <h2 id="squad-synergy-title">솔로 랭크 활동 중 · 소속 팀 없음</h2>
          </div>
          <span className="synergy-meta-pill">{game.seasonMeta.name}</span>
        </div>

        <div className="synergy-members is-solo-member">
          <div className="synergy-member player">
            <div className="experiment-avatar" style={{ borderColor: asset.accentColor }} aria-hidden="true">
              {asset.imageUrl ? (
                <img src={asset.imageUrl} alt="" />
              ) : (
                <span style={{ color: asset.accentColor }}>{asset.monogram}</span>
              )}
              <i className="avatar-role-badge">
                <RoleIcon role={game.role} size={12} />
              </i>
            </div>
            <div className="synergy-member-info">
              <b>
                {game.main} <small>나</small>
              </b>
              <span>
                {game.role} · {game.name}
              </span>
            </div>
            {player?.metaFit && <em className="meta-fit-badge">메타 +5</em>}
          </div>
        </div>

        <div className="solo-squad-notice">
          <p>
            {competitionsUnlocked
              ? '대회 무대가 열렸습니다! 팀·로스터 탭에서 트라이아웃으로 팀을 구하면 3인 스쿼드와 시너지 HUD가 활성화됩니다.'
              : '미스릴(7,600 RP) 이상 또는 인지도 5 이상을 달성해 대회를 해금하고 팀을 구하면 3인 스쿼드와 시너지가 열립니다.'}
          </p>
          {competitionsUnlocked && onGoTeam && (
            <button type="button" className="focus-apply-btn" onClick={onGoTeam}>
              팀 구하러 가기 →
            </button>
          )}
        </div>

        <div className="synergy-vitals">
          <div className="vital-meter">
            <span>
              주력 숙련도 <b>{game.mastery[game.main] ?? 0}</b>
            </span>
            <i>
              <i style={{ width: `${game.mastery[game.main] ?? 0}%` }} />
            </i>
          </div>
          <div className="vital-meter">
            <span>
              멘탈 <b>{game.morale}</b>
            </span>
            <i>
              <i style={{ width: `${game.morale}%` }} />
            </i>
          </div>
          <div className="vital-league">
            <small>현재 리그</small>
            <b>{game.careerLeague}</b>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="panel synergy-hud" aria-labelledby="squad-synergy-title">
      <div className="synergy-hud-head">
        <div>
          <p className="eyebrow">SQUAD & SYNERGY HUD</p>
          <h2 id="squad-synergy-title">3인 스쿼드 · 활성 시너지 {synergy.activeCount}개</h2>
        </div>
        <span className="synergy-meta-pill">{game.seasonMeta.name}</span>
      </div>

      <div className="synergy-members">
        {synergy.members.map((member, index) => {
          const asset = getExperimentAsset(member.experiment, member.role);
          return (
            <div
              key={`${member.name}-${member.experiment}-${index}`}
              className={member.isPlayer ? 'synergy-member player' : 'synergy-member'}
            >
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
                  <RoleIcon role={member.role} size={12} />
                </i>
              </div>
              <div className="synergy-member-info">
                <b>
                  {member.experiment} {member.isPlayer && <small>나</small>}
                </b>
                <span>
                  {member.role ?? '미배정'} · {member.name}
                </span>
              </div>
              {member.metaFit && <em className="meta-fit-badge">메타 +5</em>}
            </div>
          );
        })}
      </div>

      <div className="synergy-traits">
        {synergy.traits.map((trait) => (
          <div key={trait.id} className={trait.active ? 'synergy-trait active' : 'synergy-trait'}>
            <span>
              <b>{trait.label}</b>
              <small>{trait.detail}</small>
            </span>
            {trait.bonusText && <em>{trait.bonusText}</em>}
          </div>
        ))}
      </div>

      <div className="synergy-vitals">
        <div className="vital-meter">
          <span>
            주력 숙련도 <b>{game.mastery[game.main] ?? 0}</b>
          </span>
          <i>
            <i style={{ width: `${game.mastery[game.main] ?? 0}%` }} />
          </i>
        </div>
        <div className="vital-meter">
          <span>
            멘탈 <b>{game.morale}</b>
          </span>
          <i>
            <i style={{ width: `${game.morale}%` }} />
          </i>
        </div>
        <div className="vital-league">
          <small>현재 리그</small>
          <b>{game.careerLeague}</b>
        </div>
      </div>
    </section>
  );
}
