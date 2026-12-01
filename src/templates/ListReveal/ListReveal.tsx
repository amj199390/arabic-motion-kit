import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {AccentRule, ExitWrapper} from '../../components/motion';
import {useLayout} from '../../components/layout';
import {Stage} from '../../components/Stage';
import {WordReveal} from '../../components/WordReveal';
import {detectDirection, type Direction} from '../../core/arabic/direction';
import {formatNumber} from '../../core/arabic/digits';
import {parseEmphasis} from '../../core/arabic/emphasis';
import {cleanText} from '../../core/arabic/normalize';
import {fontStack, resolveTheme, withFontsFor, type Theme} from '../../theme/themes';
import {exitFrames} from '../common';
import {listRevealTiming, type ListRevealProps} from './schema';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Item: React.FC<{
  readonly index: number;
  readonly text: string;
  readonly startFrame: number;
  readonly theme: Theme;
  readonly numbering: ListRevealProps['numbering'];
  readonly dir: Direction;
  readonly u: number;
  readonly fontSize: number;
}> = ({index, text, startFrame, theme, numbering, dir, u, fontSize}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({
    frame: frame - startFrame,
    fps,
    config: {damping: 200},
    durationInFrames: Math.round(0.7 * fps),
  });
  const badgePop = spring({
    frame: frame - startFrame,
    fps,
    config: {damping: 12, stiffness: 160},
    durationInFrames: Math.round(0.6 * fps),
  });
  const badge = numbering === 'none' ? '' : formatNumber(index + 1, {digits: numbering});
  const badgeSize = fontSize * 1.55;
  // Items slide in from the side where reading starts: from the right for Arabic.
  const fromX = (dir === 'rtl' ? 1 : -1) * 70 * u;

  return (
    <div
      dir={dir}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 30 * u,
        opacity: interpolate(frame - startFrame, [0, Math.round(0.3 * fps)], [0, 1], clamp),
        translate: `${(1 - p) * fromX}px 0`,
      }}
    >
      <div
        style={{
          flex: 'none',
          width: badgeSize,
          height: badgeSize,
          borderRadius: '50%',
          backgroundColor: theme.accent,
          color: theme.onAccent,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: fontStack(theme.heading.family),
          fontWeight: theme.heading.weight,
          fontSize: fontSize * 0.82,
          lineHeight: 1,
          scale: String(0.4 + 0.6 * badgePop),
        }}
      >
        {badge || (
          <span
            style={{
              width: '0.32em',
              height: '0.32em',
              borderRadius: '50%',
              backgroundColor: theme.onAccent,
            }}
          />
        )}
      </div>
      <div
        dir={detectDirection(text)}
        style={{
          color: theme.text,
          fontFamily: fontStack(theme.body.family),
          fontWeight: theme.body.weight,
          fontSize,
          lineHeight: 1.45,
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const ListReveal: React.FC<ListRevealProps> = (props) => {
  const {fps} = useVideoConfig();
  const {u, isPortrait, contentWidth, safePadding} = useLayout();
  const timing = listRevealTiming(props, fps);

  const title = parseEmphasis(cleanText(props.title));
  const items = props.items.map((item) => cleanText(item)).filter(Boolean);
  const titleText = title.map((w) => w.text).join(' ');
  const theme = withFontsFor(resolveTheme(props.theme, props.accentColor), [titleText, ...items]);
  const dir = detectDirection([titleText, ...items].join(' '));
  const itemSize = (isPortrait ? 52 : items.length > 5 ? 44 : 50) * u;

  return (
    <Stage theme={theme} pattern>
      <ExitWrapper startFrame={timing.exitStart} durationFrames={exitFrames(fps)} distance={36 * u}>
        <AbsoluteFill
          dir={dir}
          style={{
            justifyContent: 'center',
            // Wide frames: centre the list block (its lines stay aligned to the reading side).
            alignItems: isPortrait ? 'flex-start' : 'center',
            padding: safePadding,
          }}
        >
          <div
            dir={dir}
            style={{
              maxWidth: isPortrait ? contentWidth : Math.min(contentWidth, 1280 * u),
              display: 'flex',
              flexDirection: 'column',
              gap: (isPortrait ? 44 : 34) * u,
            }}
          >
            {title.length > 0 ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 22 * u,
                  marginBottom: 14 * u,
                }}
              >
                <WordReveal
                  words={title}
                  dir={dir}
                  startFrame={timing.titleStart}
                  staggerFrames={3}
                  emphasisColor={theme.accent}
                  style={{
                    color: theme.text,
                    fontFamily: fontStack(theme.heading.family),
                    fontWeight: theme.heading.weight,
                    fontSize: (isPortrait ? 84 : 80) * u,
                    lineHeight: 1.3,
                  }}
                />
                <AccentRule
                  startFrame={timing.titleStart + Math.round(0.4 * fps)}
                  color={theme.accent}
                  width={160 * u}
                  thickness={7 * u}
                  dir={dir}
                />
              </div>
            ) : null}
            {items.map((item, i) => (
              <Item
                key={i}
                index={i}
                text={item}
                startFrame={timing.itemsStart + i * timing.itemStep}
                theme={theme}
                numbering={props.numbering}
                dir={dir}
                u={u}
                fontSize={itemSize}
              />
            ))}
          </div>
        </AbsoluteFill>
      </ExitWrapper>
    </Stage>
  );
};
