import type { Rank, Role } from '../engine/game';
import { getRankAsset } from '../adapters/assetRegistry';

type TierEmblemProps = {
  rank: Rank;
  size?: number;
  className?: string;
};

const TIER_SECONDARY: Record<Rank, string> = {
  아이언: '#4c5366',
  브론즈: '#7d4e31',
  실버: '#6e7e99',
  골드: '#b57b1c',
  플래티넘: '#258780',
  다이아몬드: '#3566c9',
  메테오라이트: '#6c3fd1',
  미스릴: '#299c72',
  데미갓: '#c94e2c',
  이터니티: '#b8256b',
};

const TIER_LEVEL: Record<Rank, number> = {
  아이언: 1,
  브론즈: 2,
  실버: 3,
  골드: 4,
  플래티넘: 5,
  다이아몬드: 6,
  메테오라이트: 7,
  미스릴: 8,
  데미갓: 9,
  이터니티: 10,
};

export function TierEmblem({ rank, size = 28, className = '' }: TierEmblemProps) {
  const asset = getRankAsset(rank);
  const secondary = TIER_SECONDARY[rank];
  const level = TIER_LEVEL[rank];

  if (asset.iconUrl) {
    return (
      <img
        src={asset.iconUrl}
        alt=""
        width={size}
        height={size}
        className={`tier-emblem-img ${className}`.trim()}
        aria-hidden="true"
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      className={`tier-emblem ${className}`.trim()}
      aria-hidden="true"
    >
      <path
        d="M18 2.5L31 9.5V22.5L18 33.5L5 22.5V9.5L18 2.5Z"
        fill={secondary}
        fillOpacity="0.28"
        stroke={asset.accentColor}
        strokeWidth="2"
      />
      {level >= 7 && (
        <path
          d="M18 5.5L28 11V21.2L18 30L8 21.2V11L18 5.5Z"
          stroke={asset.accentColor}
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      )}
      {level >= 9 ? (
        <path
          d="M18 8.5L21.2 15L28 16L23 20.6L24.2 27.2L18 23.8L11.8 27.2L13 20.6L8 16L14.8 15L18 8.5Z"
          fill={asset.accentColor}
        />
      ) : level >= 5 ? (
        <path d="M18 9L25.5 18L18 27L10.5 18L18 9Z" fill={asset.accentColor} />
      ) : (
        <path d="M18 11L24 18L18 25L12 18L18 11Z" stroke={asset.accentColor} strokeWidth="2.2" />
      )}
      {level === 10 && <circle cx="18" cy="18" r="2.6" fill="#fff6d6" />}
    </svg>
  );
}

type RoleIconProps = {
  role: Role | null | undefined;
  size?: number;
  className?: string;
};

const ROLE_COLORS: Record<Role, string> = {
  탱커: '#58b4ff',
  '근거리 딜러': '#ff765d',
  '원거리 딜러': '#f4bd55',
  '스킬 증폭 딜러': '#b388ff',
  서포터: '#62d9a8',
  하이퍼캐리: '#ff5f9e',
};

export function RoleIcon({ role, size = 16, className = '' }: RoleIconProps) {
  const color = role ? ROLE_COLORS[role] : '#aeb9dc';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      className={`role-icon ${className}`.trim()}
      aria-hidden="true"
    >
      {role === '탱커' && (
        <path
          d="M10 2.5L16.5 5.2V10.4C16.5 14.1 13.7 16.9 10 18C6.3 16.9 3.5 14.1 3.5 10.4V5.2L10 2.5Z"
          stroke={color}
          strokeWidth="1.8"
          fill={color}
          fillOpacity="0.18"
        />
      )}
      {role === '근거리 딜러' && (
        <path
          d="M15.8 4.2L9.2 10.8M15.8 4.2L15.4 8.6M15.8 4.2L11.4 4.6M4.2 15.8L8.2 11.8M6.5 9.8L10.2 13.5"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {role === '원거리 딜러' && (
        <>
          <circle cx="10" cy="10" r="5.5" stroke={color} strokeWidth="1.7" />
          <path
            d="M10 2.2V5M10 15V17.8M2.2 10H5M15 10H17.8"
            stroke={color}
            strokeWidth="1.7"
            strokeLinecap="round"
          />
          <circle cx="10" cy="10" r="1.6" fill={color} />
        </>
      )}
      {role === '스킬 증폭 딜러' && (
        <path
          d="M10 2.5L12.1 7.9L17.5 10L12.1 12.1L10 17.5L7.9 12.1L2.5 10L7.9 7.9L10 2.5Z"
          fill={color}
          fillOpacity="0.22"
          stroke={color}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {role === '서포터' && (
        <path d="M10 3.5V16.5M3.5 10H16.5" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      )}
      {role === '하이퍼캐리' && (
        <path
          d="M11.2 2.4L4.8 11H9.8L8.8 17.6L15.2 9H10.2L11.2 2.4Z"
          fill={color}
          fillOpacity="0.25"
          stroke={color}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      )}
      {!role && <circle cx="10" cy="10" r="5" stroke={color} strokeWidth="1.6" />}
    </svg>
  );
}
