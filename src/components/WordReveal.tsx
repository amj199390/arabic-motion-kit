import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {detectDirection, type Direction} from '../core/arabic/direction';
import type {EmphasisWord} from '../core/arabic/emphasis';
import {BidiWords} from './BidiWords';

export type RevealVariant = 'rise' | 'fade' | 'pop';

/**
 * Reveals text word by word, in reading order.
 *
 * Arabic is animated per word, never per letter, so letters stay joined. The
 * container gets an explicit `dir`, otherwise inline-block words would be laid
 * out left to right and an Arabic sentence would read backwards. Runs of words in
 * the other script are grouped by `BidiWords` so they keep their own order. Each
 * word gets `dir="auto"` so Latin words keep their punctuation on the correct side.
 */
export const WordReveal: React.FC<{
  readonly words: readonly EmphasisWord[];
  readonly startFrame: number;
  readonly staggerFrames: number;
  readonly durationFrames?: number;
  readonly variant?: RevealVariant;
  readonly emphasisColor?: string;
  readonly dir?: Direction;
  readonly style?: React.CSSProperties;
}> = ({
  words,
  startFrame,
  staggerFrames,
  durationFrames,
  variant = 'rise',
  emphasisColor,
  dir,
  style,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const direction = dir ?? detectDirection(words.map((w) => w.text));
  const duration = durationFrames ?? Math.round(0.7 * fps);

  return (
    <div dir={direction} lang={direction === 'rtl' ? 'ar' : undefined} style={style}>
      <BidiWords
        items={words}
        textOf={(w) => w.text}
        dir={direction}
        renderItem={(word, i) => {
          const local = frame - startFrame - i * staggerFrames;
          const p = spring({frame: local, fps, durationInFrames: duration, config: {damping: 200}});
          const opacity = interpolate(local, [0, duration * 0.45], [0, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
            easing: Easing.out(Easing.quad),
          });
          const color = word.emphasized && emphasisColor ? emphasisColor : undefined;
          return (
            <span
              style={{
                display: 'inline-block',
                // Clip only the bottom edge so tall Arabic marks and wide swashes are never cut.
                clipPath: variant === 'rise' ? 'inset(-60% -40% 0 -40%)' : undefined,
                paddingBottom: variant === 'rise' ? '0.28em' : undefined,
                marginBottom: variant === 'rise' ? '-0.28em' : undefined,
              }}
            >
              <span
                dir="auto"
                style={{
                  display: 'inline-block',
                  color,
                  opacity: variant === 'rise' ? Math.min(1, opacity * 1.6) : opacity,
                  translate:
                    variant === 'rise'
                      ? `0 ${(1 - p) * 115}%`
                      : variant === 'fade'
                        ? `0 ${(1 - p) * 0.35}em`
                        : undefined,
                  scale: variant === 'pop' ? String(0.7 + 0.3 * p) : undefined,
                }}
              >
                {word.text}
              </span>
            </span>
          );
        }}
      />
    </div>
  );
};
