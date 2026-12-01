import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Direction} from '../core/arabic/direction';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** A line that grows from the side where reading starts (right for Arabic). */
export const AccentRule: React.FC<{
  readonly startFrame: number;
  readonly color: string;
  readonly width: number;
  readonly thickness: number;
  readonly dir: Direction;
  readonly style?: React.CSSProperties;
}> = ({startFrame, color, width, thickness, dir, style}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <div
      style={{
        width,
        height: thickness,
        borderRadius: thickness,
        backgroundColor: color,
        transformOrigin: dir === 'rtl' ? 'right center' : 'left center',
        scale: `${spring({frame: frame - startFrame, fps, config: {damping: 200}, durationInFrames: Math.round(0.8 * fps)})} 1`,
        ...style,
      }}
    />
  );
};

/** Fades and lifts its children in, starting at `startFrame`. */
export const FadeRise: React.FC<{
  readonly startFrame: number;
  readonly distance?: number;
  readonly style?: React.CSSProperties;
  readonly children: React.ReactNode;
}> = ({startFrame, distance = 24, style, children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({
    frame: frame - startFrame,
    fps,
    config: {damping: 200},
    durationInFrames: Math.round(0.7 * fps),
  });
  return (
    <div
      style={{
        opacity: interpolate(frame - startFrame, [0, Math.round(0.35 * fps)], [0, 1], clamp),
        translate: `0 ${(1 - p) * distance}px`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** The shared exit: everything lifts and fades out over the last frames. */
export const ExitWrapper: React.FC<{
  readonly startFrame: number;
  readonly durationFrames: number;
  readonly distance: number;
  readonly children: React.ReactNode;
}> = ({startFrame, durationFrames, distance, children}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [startFrame, startFrame + durationFrames], [0, 1], {
    ...clamp,
    easing: Easing.in(Easing.cubic),
  });
  return (
    <div
      style={{position: 'absolute', inset: 0, opacity: 1 - p, translate: `0 ${-p * distance}px`}}
    >
      {children}
    </div>
  );
};
