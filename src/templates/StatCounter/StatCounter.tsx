import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {ExitWrapper, FadeRise} from '../../components/motion';
import {useLayout} from '../../components/layout';
import {Stage} from '../../components/Stage';
import {detectDirection} from '../../core/arabic/direction';
import {formatNumber} from '../../core/arabic/digits';
import {cleanText} from '../../core/arabic/normalize';
import {digitWidthEm} from '../../theme/font-coverage';
import {fontStack, resolveTheme, withFontsFor, type Theme} from '../../theme/themes';
import {exitFrames} from '../common';
import {statCounterTiming, type StatCounterProps} from './schema';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const DIGIT = /[0-9\u0660-\u0669]/;

/**
 * Each digit sits in a fixed-width box so the number does not jitter while counting.
 * The box width is measured from the font files (src/theme/font-coverage.ts).
 */
const TabularNumber: React.FC<{readonly text: string; readonly digitWidthEm: number}> = ({
  text,
  digitWidthEm,
}) => (
  <span dir="ltr" style={{unicodeBidi: 'isolate', whiteSpace: 'nowrap'}}>
    {[...text].map((ch, i) =>
      DIGIT.test(ch) ? (
        <span
          key={i}
          style={{display: 'inline-block', width: `${digitWidthEm}em`, textAlign: 'center'}}
        >
          {ch}
        </span>
      ) : (
        <span key={i}>{ch}</span>
      ),
    )}
  </span>
);

const Ring: React.FC<{
  readonly theme: Theme;
  readonly size: number;
  readonly stroke: number;
  readonly progress: number;
}> = ({theme, size, stroke, progress}) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} style={{position: 'absolute', rotate: '-90deg'}} aria-hidden>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={theme.text}
        strokeOpacity={0.1}
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={theme.accent}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - Math.max(0, Math.min(1, progress)))}
        opacity={progress > 0.001 ? 1 : 0}
      />
    </svg>
  );
};

export const StatCounter: React.FC<StatCounterProps> = (props) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {u, isPortrait, contentWidth, safePadding} = useLayout();
  const timing = statCounterTiming(props, fps);

  const progress = interpolate(frame, [timing.countStart, timing.countEnd], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const current = props.from + (props.value - props.from) * progress;
  const text = formatNumber(current, {digits: props.digits, decimals: props.decimals});
  const finalText = formatNumber(props.value, {digits: props.digits, decimals: props.decimals});

  const label = cleanText(props.label);
  const note = cleanText(props.note);
  const prefix = cleanText(props.prefix);
  const suffix = cleanText(props.suffix);
  const fromText = formatNumber(props.from, {digits: props.digits, decimals: props.decimals});
  // Include the numbers: Tajawal, for example, has no Arabic thousands separator (٬).
  const theme = withFontsFor(resolveTheme(props.theme, props.accentColor), [
    label,
    note,
    prefix,
    suffix,
    finalText,
    fromText,
  ]);
  const dir = detectDirection(`${label} ${suffix} ${prefix}`);

  const ringSize = (isPortrait ? 760 : 600) * u;
  const available = props.ring ? ringSize * 0.78 : contentWidth;
  const charCount = finalText.length + (prefix.length + suffix.length) * 0.5;
  const numberSize = Math.min((isPortrait ? 230 : 220) * u, available / (charCount * 0.64));

  const pop = spring({
    frame: frame - timing.countStart + 4,
    fps,
    config: {damping: 15, stiffness: 120},
    durationInFrames: Math.round(0.8 * fps),
  });
  const ringProgress = (props.from + (props.value - props.from) * progress) / props.ringMax;

  const affix = (value: string) => (
    <span
      style={{
        color: theme.accent,
        fontSize: '0.42em',
        fontFamily: fontStack(theme.heading.family),
        alignSelf: 'center',
        marginInline: '0.18em',
      }}
    >
      {value}
    </span>
  );

  const numberRow = (
    <div
      dir={dir}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: theme.text,
        fontFamily: fontStack(theme.heading.family),
        fontWeight: theme.heading.weight,
        fontSize: numberSize,
        lineHeight: 1.15,
        opacity: interpolate(
          frame - timing.countStart + 4,
          [0, Math.round(0.3 * fps)],
          [0, 1],
          clamp,
        ),
        scale: String(0.82 + 0.18 * pop),
      }}
    >
      {prefix ? affix(prefix) : null}
      <TabularNumber text={text} digitWidthEm={digitWidthEm[theme.heading.family][props.digits]} />
      {suffix ? affix(suffix) : null}
    </div>
  );

  return (
    <Stage theme={theme} pattern>
      <ExitWrapper startFrame={timing.exitStart} durationFrames={exitFrames(fps)} distance={36 * u}>
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            gap: 40 * u,
            padding: safePadding,
          }}
        >
          {props.ring ? (
            <div
              style={{
                position: 'relative',
                width: ringSize,
                height: ringSize,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ring theme={theme} size={ringSize} stroke={22 * u} progress={ringProgress} />
              {numberRow}
            </div>
          ) : (
            numberRow
          )}
          {label ? (
            <FadeRise startFrame={timing.labelStart} distance={18 * u}>
              <div
                dir={detectDirection(label)}
                style={{
                  textAlign: 'center',
                  maxWidth: contentWidth,
                  color: theme.text,
                  fontFamily: fontStack(theme.body.family),
                  fontWeight: theme.body.weight,
                  fontSize: (isPortrait ? 56 : 52) * u,
                  lineHeight: 1.5,
                }}
              >
                {label}
              </div>
              {note ? (
                <div
                  dir={detectDirection(note)}
                  style={{
                    marginTop: 14 * u,
                    textAlign: 'center',
                    color: theme.muted,
                    fontFamily: fontStack(theme.body.family),
                    fontWeight: theme.body.weight,
                    fontSize: 30 * u,
                    lineHeight: 1.5,
                  }}
                >
                  {note}
                </div>
              ) : null}
            </FadeRise>
          ) : null}
        </AbsoluteFill>
      </ExitWrapper>
    </Stage>
  );
};
