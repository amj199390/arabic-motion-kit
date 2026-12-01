import React from 'react';
import {Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {detectDirection, type Direction} from '../core/arabic/direction';
import type {EmphasisWord} from '../core/arabic/emphasis';
import {splitArabicLetters} from '../core/arabic/split';
import {BidiWords} from './BidiWords';

/**
 * Reveals text letter by letter while Arabic letters stay joined.
 *
 * Each word is split with `splitArabicLetters`, which keeps harakat, lam-alef and
 * digit runs together and adds zero-width joiners, so every unit is drawn in its
 * connected form. Units appear in reading order (right to left for Arabic).
 */
export const LetterReveal: React.FC<{
  readonly words: readonly EmphasisWord[];
  readonly startFrame: number;
  readonly staggerFrames: number;
  readonly durationFrames?: number;
  readonly emphasisColor?: string;
  readonly dir?: Direction;
  readonly style?: React.CSSProperties;
}> = ({words, startFrame, staggerFrames, durationFrames, emphasisColor, dir, style}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const direction = dir ?? detectDirection(words.map((w) => w.text));
  const duration = durationFrames ?? Math.round(0.5 * fps);
  const units = words.map((w) => splitArabicLetters(w.text));
  // Index of each word's first letter in reading order, for the stagger.
  const firstUnit = units.reduce<number[]>((acc, u, i) => {
    acc.push(i === 0 ? 0 : (acc[i - 1] ?? 0) + (units[i - 1]?.length ?? 0));
    return acc;
  }, []);

  return (
    <div dir={direction} lang={direction === 'rtl' ? 'ar' : undefined} style={style}>
      <BidiWords
        items={words}
        textOf={(w) => w.text}
        dir={direction}
        renderItem={(word, w) => (
          // Letter units are inline-blocks, which bidi treats as neutral: give each word an explicit direction.
          <span
            dir={detectDirection(word.text, direction)}
            style={{display: 'inline-block', color: word.emphasized ? emphasisColor : undefined}}
          >
            {(units[w] ?? []).map((unit, i) => {
              const local = frame - startFrame - ((firstUnit[w] ?? 0) + i) * staggerFrames;
              const p = spring({
                frame: local,
                fps,
                durationInFrames: duration,
                config: {damping: 200},
              });
              return (
                <span
                  key={i}
                  style={{
                    display: 'inline-block',
                    opacity: interpolate(local, [0, duration * 0.4], [0, 1], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                      easing: Easing.out(Easing.quad),
                    }),
                    translate: `0 ${(1 - p) * 0.45}em`,
                  }}
                >
                  {unit}
                </span>
              );
            })}
          </span>
        )}
      />
    </div>
  );
};
