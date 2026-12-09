import { useId } from 'react';
import { cn } from '@renderer/lib/utils';

interface MarsLogoProps {
  size?: number;
  className?: string;
}

export function MarsLogo({ size = 22, className }: MarsLogoProps) {
  const uid = useId().replace(/:/g, '');
  const orbGradId = `mars-orb-${uid}`;
  const ringGradId = `mars-ring-${uid}`;
  const frontClipId = `mars-front-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <defs>
        <radialGradient
          id={orbGradId}
          cx="35%"
          cy="30%"
          r="70%"
          fx="35%"
          fy="30%"
        >
          <stop offset="0%" stopColor="#FF976B" />
          <stop offset="52%" stopColor="#E64A2E" />
          <stop offset="100%" stopColor="#8F1D22" />
        </radialGradient>

        <linearGradient id={ringGradId} x1="4" y1="12" x2="28" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFB08E" stopOpacity="0.6" />
          <stop offset="50%" stopColor="#FFE1D2" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FF9D76" stopOpacity="0.7" />
        </linearGradient>

        <clipPath id={frontClipId}>
          <rect x="0" y="16" width="32" height="16" />
        </clipPath>
      </defs>

      {/* Back half of orbital ring */}
      <g transform="rotate(-24 16 16)">
        <ellipse
          cx="16"
          cy="16"
          rx="13.2"
          ry="4.4"
          stroke="#E86246"
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
      </g>

      {/* Mars planet sphere */}
      <circle cx="16" cy="16" r="8.4" fill={`url(#${orbGradId})`} />

      {/* Subtle rim highlight */}
      <circle
        cx="16"
        cy="16"
        r="8.1"
        stroke="#FFFFFF"
        strokeOpacity="0.16"
        strokeWidth="0.6"
      />

      {/* Front arc sweeping across lower half */}
      <g transform="rotate(-24 16 16)" clipPath={`url(#${frontClipId})`}>
        <ellipse
          cx="16"
          cy="16"
          rx="13.2"
          ry="4.4"
          stroke={`url(#${ringGradId})`}
          strokeWidth="1.65"
          strokeLinecap="round"
        />
      </g>

      {/* Orbiting satellite dot */}
      <circle cx="25.6" cy="11.2" r="1.45" fill="#FF9266" />
      <circle cx="25.6" cy="11.2" r="0.75" fill="#FFF3EC" />
    </svg>
  );
}
