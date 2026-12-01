import React, {useId} from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Theme} from '../theme/themes';
import {useLayout} from './layout';

/**
 * A slowly drifting lattice of eight-pointed stars (two overlapping squares),
 * a motif found across Islamic geometric design. Pure SVG: cheap to rasterise on a CPU.
 */
export const StarPattern: React.FC<{readonly theme: Theme}> = ({theme}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {u} = useLayout();
  const id = `amk-star-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const tile = 150 * u;
  const r = tile * 0.24;
  const tip = r * Math.SQRT2;
  const half = tile / 2;
  const drift = (frame / fps) * 6 * u;
  // Outline of the star made by two overlapping squares: 8 tips, 8 inner corners.
  const inner = r / Math.cos(Math.PI / 8);
  const star = Array.from({length: 16}, (_, i) => {
    const radius = i % 2 === 0 ? tip : inner;
    const angle = (i * Math.PI) / 8 - Math.PI / 2;
    return `${(radius * Math.cos(angle)).toFixed(2)},${(radius * Math.sin(angle)).toFixed(2)}`;
  }).join(' ');

  return (
    <AbsoluteFill
      style={{
        opacity: interpolate(frame, [0, Math.round(0.8 * fps)], [0, theme.patternOpacity], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
        maskImage: 'radial-gradient(ellipse 85% 75% at 72% 28%, #000 25%, transparent 88%)',
        WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 72% 28%, #000 25%, transparent 88%)',
      }}
    >
      <svg width="100%" height="100%" aria-hidden>
        <defs>
          <pattern
            id={id}
            width={tile}
            height={tile}
            patternUnits="userSpaceOnUse"
            patternTransform={`translate(${-drift} ${drift * 0.5})`}
          >
            <g
              transform={`translate(${half} ${half})`}
              fill="none"
              stroke={theme.pattern}
              strokeWidth={1.6 * u}
            >
              <polygon points={star} strokeLinejoin="round" />
              <circle r={r * 0.42} />
              <path
                d={[
                  `M0 ${-tip}V${-half}`,
                  `M0 ${tip}V${half}`,
                  `M${-tip} 0H${-half}`,
                  `M${tip} 0H${half}`,
                  `M${r} ${r}L${half} ${half}`,
                  `M${-r} ${r}L${-half} ${half}`,
                  `M${r} ${-r}L${half} ${-half}`,
                  `M${-r} ${-r}L${-half} ${-half}`,
                ].join('')}
              />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </AbsoluteFill>
  );
};
