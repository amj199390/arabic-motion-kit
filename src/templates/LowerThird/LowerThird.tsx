import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {useLayout} from '../../components/layout';
import {Stage} from '../../components/Stage';
import {WordReveal} from '../../components/WordReveal';
import {detectDirection} from '../../core/arabic/direction';
import {parseEmphasis} from '../../core/arabic/emphasis';
import {cleanText} from '../../core/arabic/normalize';
import {fontStack, resolveTheme, withFontsFor} from '../../theme/themes';
import {lowerThirdTiming, type LowerThirdProps} from './schema';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const LowerThird: React.FC<LowerThirdProps> = (props) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {u, isPortrait, safe} = useLayout();
  const timing = lowerThirdTiming(props, fps);

  const name = cleanText(props.name);
  const role = cleanText(props.role);
  const theme = withFontsFor(resolveTheme(props.theme, props.accentColor), [name, role]);
  const dir = detectDirection(`${name} ${role}`);
  const side = props.position === 'auto' ? (dir === 'rtl' ? 'right' : 'left') : props.position;
  const nameSize = (isPortrait ? 66 : 62) * u;

  const smooth = (start: number, frames: number) =>
    spring({frame: frame - start, fps, config: {damping: 200}, durationInFrames: frames});

  // In: accent bar grows, plate wipes out from the bar, text rises.
  const barIn = smooth(timing.barIn, Math.round(0.4 * fps));
  const plateIn = smooth(timing.plateIn, Math.round(0.6 * fps));
  // Out: text fades, plate wipes back into the bar, bar shrinks.
  const textOut = interpolate(
    frame,
    [timing.exitStart, timing.exitStart + Math.round(0.25 * fps)],
    [0, 1],
    clamp,
  );
  const plateOut = interpolate(
    frame,
    [timing.exitStart + 4, timing.exitStart + Math.round(0.55 * fps)],
    [0, 1],
    {
      ...clamp,
      easing: Easing.in(Easing.cubic),
    },
  );
  const barOut = interpolate(
    frame,
    [timing.exitStart + Math.round(0.45 * fps), timing.total - 2],
    [0, 1],
    {
      ...clamp,
      easing: Easing.in(Easing.cubic),
    },
  );

  const hidden = Math.max(0, Math.min(100, (1 - plateIn) * 100 + plateOut * 100));
  const clipPath =
    side === 'right' ? `inset(-30% 0 -30% ${hidden}%)` : `inset(-30% ${hidden}% -30% 0)`;

  const plate = (
    <div
      style={{
        clipPath,
        backgroundColor: `color-mix(in srgb, ${theme.surface} 94%, transparent)`,
        padding: `${22 * u}px ${44 * u}px ${26 * u}px`,
        borderRadius:
          side === 'right' ? `${10 * u}px 0 0 ${10 * u}px` : `0 ${10 * u}px ${10 * u}px 0`,
        boxShadow: `0 ${18 * u}px ${50 * u}px rgba(0, 0, 0, 0.32)`,
        minWidth: 360 * u,
      }}
    >
      <div style={{opacity: 1 - textOut}}>
        <WordReveal
          words={parseEmphasis(name)}
          dir={dir}
          startFrame={timing.nameIn}
          staggerFrames={2}
          durationFrames={Math.round(0.6 * fps)}
          emphasisColor={theme.accent}
          style={{
            color: theme.text,
            fontFamily: fontStack(theme.heading.family),
            fontWeight: theme.heading.weight,
            fontSize: nameSize,
            lineHeight: 1.35,
            whiteSpace: 'nowrap',
          }}
        />
        {role ? (
          <div
            dir={detectDirection(role)}
            style={{
              marginTop: 4 * u,
              color: theme.accent,
              fontFamily: fontStack(theme.body.family),
              fontWeight: theme.body.weight,
              fontSize: nameSize * 0.54,
              lineHeight: 1.5,
              whiteSpace: 'nowrap',
              opacity: interpolate(
                frame - timing.roleIn,
                [0, Math.round(0.35 * fps)],
                [0, 1],
                clamp,
              ),
              translate: `0 ${(1 - smooth(timing.roleIn, Math.round(0.6 * fps))) * 14 * u}px`,
            }}
          >
            {role}
          </div>
        ) : null}
      </div>
    </div>
  );

  const content = (
    <div
      style={{
        position: 'absolute',
        bottom: isPortrait ? safe.bottom + 60 * u : 120 * u,
        [side]: side === 'right' ? safe.right : safe.left,
        display: 'flex',
        flexDirection: side === 'right' ? 'row-reverse' : 'row',
        alignItems: 'stretch',
      }}
    >
      <div
        style={{
          width: 12 * u,
          borderRadius: 12 * u,
          backgroundColor: theme.accent,
          transformOrigin: 'center bottom',
          scale: `1 ${barIn * (1 - barOut)}`,
        }}
      />
      {plate}
    </div>
  );

  return props.background === 'transparent' ? (
    <AbsoluteFill>{content}</AbsoluteFill>
  ) : (
    <Stage theme={theme}>{content}</Stage>
  );
};
