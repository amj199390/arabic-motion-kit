import React from 'react';
import {AbsoluteFill, useVideoConfig} from 'remotion';
import {AccentRule, ExitWrapper, FadeRise} from '../../components/motion';
import {useLayout} from '../../components/layout';
import {Stage} from '../../components/Stage';
import {WordReveal} from '../../components/WordReveal';
import {detectDirection} from '../../core/arabic/direction';
import {parseEmphasis} from '../../core/arabic/emphasis';
import {cleanText} from '../../core/arabic/normalize';
import {fitFontSize} from '../../core/arabic/split';
import {fontStack, resolveTheme} from '../../theme/themes';
import {exitFrames} from '../common';
import {titleRevealTiming, type TitleRevealProps} from './schema';

export const TitleReveal: React.FC<TitleRevealProps> = (props) => {
  const {fps} = useVideoConfig();
  const {u, isPortrait, safe, width} = useLayout();
  const theme = resolveTheme(props.theme, props.accentColor);
  const timing = titleRevealTiming(props, fps);

  const words = parseEmphasis(cleanText(props.title));
  const plainTitle = words.map((w) => w.text).join(' ');
  const kicker = cleanText(props.kicker);
  const subtitle = cleanText(props.subtitle);
  const dir = detectDirection(plainTitle);
  const centered = props.align === 'center';
  const maxWidth = width - safe.x * 2;

  const titleSize = fitFontSize({
    text: plainTitle,
    maxWidthPx: maxWidth * (isPortrait ? 1 : 0.86),
    lines: isPortrait ? 3 : 2,
    max: (isPortrait ? 128 : 140) * u,
    min: 64 * u,
    glyphWidthEm: 0.5,
  });

  return (
    <Stage theme={theme} pattern={props.pattern}>
      <ExitWrapper startFrame={timing.exitStart} durationFrames={exitFrames(fps)} distance={40 * u}>
        <AbsoluteFill
          dir={dir}
          style={{
            justifyContent: 'center',
            alignItems: centered ? 'center' : 'flex-start',
            padding: `${safe.top}px ${safe.x}px ${safe.bottom}px`,
          }}
        >
          <div
            dir={dir}
            style={{
              maxWidth,
              display: 'flex',
              flexDirection: 'column',
              alignItems: centered ? 'center' : 'flex-start',
              textAlign: centered ? 'center' : 'start',
              gap: 30 * u,
            }}
          >
            {kicker ? (
              <FadeRise startFrame={timing.kickerStart} distance={18 * u}>
                <div
                  dir={detectDirection(kicker)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 18 * u,
                    color: theme.accent,
                    fontFamily: fontStack(theme.body.family),
                    fontWeight: theme.body.weight,
                    fontSize: (isPortrait ? 42 : 40) * u,
                  }}
                >
                  <span
                    style={{
                      width: 46 * u,
                      height: 5 * u,
                      borderRadius: 5 * u,
                      backgroundColor: theme.accent,
                    }}
                  />
                  {kicker}
                </div>
              </FadeRise>
            ) : null}

            <WordReveal
              words={words}
              dir={dir}
              startFrame={timing.wordsStart}
              staggerFrames={timing.wordStagger}
              durationFrames={timing.wordDuration}
              variant="rise"
              emphasisColor={theme.accent}
              style={{
                color: theme.text,
                fontFamily: fontStack(theme.heading.family),
                fontWeight: theme.heading.weight,
                fontSize: titleSize,
                lineHeight: 1.32,
              }}
            />

            <AccentRule
              startFrame={timing.ruleStart}
              color={theme.accent}
              width={220 * u}
              thickness={9 * u}
              dir={dir}
            />

            {subtitle ? (
              <FadeRise startFrame={timing.subtitleStart} distance={20 * u}>
                <div
                  dir={detectDirection(subtitle)}
                  style={{
                    color: theme.muted,
                    fontFamily: fontStack(theme.body.family),
                    fontWeight: theme.body.weight,
                    fontSize: (isPortrait ? 46 : 44) * u,
                    lineHeight: 1.55,
                    maxWidth: maxWidth * (isPortrait ? 1 : 0.75),
                  }}
                >
                  {subtitle}
                </div>
              </FadeRise>
            ) : null}
          </div>
        </AbsoluteFill>
      </ExitWrapper>
    </Stage>
  );
};
