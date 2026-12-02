import React from 'react';

interface KartIconProps {
  color: string;
  accent?: string;
  size?: number;
  direction?: 'right' | 'left';
  spinning?: boolean;
  className?: string;
}

export const KartIcon: React.FC<KartIconProps> = ({
  color,
  accent = '#090C24',
  size = 32,
  direction = 'right',
  spinning = false,
  className = '',
}) => {
  const height = Math.round(size * 0.72);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 64 46"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{
        transform: direction === 'left' ? 'scaleX(-1)' : undefined,
        flexShrink: 0,
      }}
    >
      {/* Exhaust flame / boost */}
      <path
        d="M2 27 L10 23 L10 31 Z"
        fill="#FFD500"
        stroke="#FF6B1A"
        strokeWidth="1.5"
      />
      {/* Rear Spoiler */}
      <path
        d="M8 14 L18 14 L15 24 L8 24 Z"
        fill={accent}
        stroke="#090C24"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Driver Helmet */}
      <circle
        cx="31"
        cy="14"
        r="8.5"
        fill="#FFFFFF"
        stroke="#090C24"
        strokeWidth="2.5"
      />
      {/* Visor */}
      <path
        d="M32 10.5 H38.5 C39.5 13.5 39 16 36.5 17.5 H31.5 Z"
        fill="#1E90FF"
        stroke="#090C24"
        strokeWidth="1.8"
      />
      {/* Kart Chassis */}
      <path
        d="M12 22 C12 19 16 18 22 18 H44 C51 18 57 22 58 28 C58 31 55 33 51 33 H13 C10 33 9 29 12 22 Z"
        fill={color}
        stroke="#090C24"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Glossy Stripe */}
      <path
        d="M20 21 H45 C49 21 52 23 53 25 H18 Z"
        fill="rgba(255,255,255,0.38)"
      />
      {/* Front Nose Accent */}
      <rect
        x="48"
        y="24"
        width="7"
        height="4"
        rx="2"
        fill="#FFD500"
        stroke="#090C24"
        strokeWidth="1.6"
      />
      {/* Rear Wheel */}
      <g>
        <circle cx="19" cy="34" r="8.5" fill="#181C3A" stroke="#090C24" strokeWidth="2.6" />
        <circle cx="19" cy="34" r="3.6" fill="#E2E8F0" />
        {spinning && (
          <path
            d="M19 28 V40 M13 34 H25"
            stroke="#090C24"
            strokeWidth="1.5"
            opacity="0.6"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 19 34"
              to="360 19 34"
              dur="0.45s"
              repeatCount="indefinite"
            />
          </path>
        )}
      </g>
      {/* Front Wheel */}
      <g>
        <circle cx="46" cy="34" r="7.8" fill="#181C3A" stroke="#090C24" strokeWidth="2.6" />
        <circle cx="46" cy="34" r="3.2" fill="#E2E8F0" />
        {spinning && (
          <path
            d="M46 28.5 V39.5 M40.5 34 H51.5"
            stroke="#090C24"
            strokeWidth="1.5"
            opacity="0.6"
          >
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 46 34"
              to="360 46 34"
              dur="0.45s"
              repeatCount="indefinite"
            />
          </path>
        )}
      </g>
    </svg>
  );
};
