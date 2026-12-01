import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {AccentRule, ExitWrapper, FadeRise} from '../../components/motion';
import {useLayout} from '../../components/layout';
import {Stage} from '../../components/Stage';
import {WordReveal} from '../../components/WordReveal';
import {detectDirection} from '../../core/arabic/direction';
import {parseEmphasis} from '../../core/arabic/emphasis';
import {cleanText} from '../../core/arabic/normalize';
import {fitFontSize} from '../../core/arabic/split';
import {fontStack, resolveTheme, withFontsFor, type Theme} from '../../theme/themes';
import {exitFrames} from '../common';
import {quoteCardTiming, type QuoteCardProps} from './schema';

/** The large decorative quotation mark. Its own component so only it re-renders for its spring. */
const QuoteMark: React.FC<{
  readonly theme: Theme;
  readonly size: number;
  readonly rtl: boolean;
}> = ({theme, size, rtl}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({
    frame,
    fps,
    config: {damping: 16, stiffness: 120},
    durationInFrames: Math.round(0.9 * fps),
  });
  return (
    <div
      aria-hidden
      dir="ltr"
      style={{
        fontFamily: fontStack('Amiri'),
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1,
        height: size * 0.45,
        color: theme.accent,
        opacity: interpolate(frame, [0, Math.round(0.4 * fps)], [0, 0.9], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        }),
        // The calligraphic “ from Amiri, mirrored for right-to-left quotes so it opens on the right.
        scale: `${(rtl ? -1 : 1) * (0.6 + 0.4 * p)} ${0.6 + 0.4 * p}`,
        rotate: `${(1 - p) * (rtl ? 12 : -12)}deg`,
      }}
    >
      {'“'}
    </div>
  );
};

export const QuoteCard: React.FC<QuoteCardProps> = (props) => {
  const {fps} = useVideoConfig();
  const {u, isPortrait, contentWidth, safePadding} = useLayout();
  const timing = quoteCardTiming(props, fps);

  const words = parseEmphasis(cleanText(props.quote));
  const plain = words.map((w) => w.text).join(' ');
  const author = cleanText(props.author);
  const source = cleanText(props.source);
  const theme = withFontsFor(resolveTheme(props.theme, props.accentColor), [plain, author, source]);
  const dir = detectDirection(plain);
  const maxWidth = Math.min(contentWidth, (isPortrait ? 920 : 1400) * u);

  const quoteSize = fitFontSize({
    text: plain,
    maxWidthPx: maxWidth,
    lines: isPortrait ? 6 : 4,
    max: (isPortrait ? 104 : 96) * u,
    min: 42 * u,
    glyphWidthEm: 0.42,
  });

  return (
    <Stage theme={theme} pattern={props.pattern}>
      <ExitWrapper startFrame={timing.exitStart} durationFrames={exitFrames(fps)} distance={36 * u}>
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: safePadding,
          }}
        >
          <div
            dir={dir}
            style={{
              maxWidth,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 34 * u,
            }}
          >
            <QuoteMark theme={theme} size={260 * u} rtl={dir === 'rtl'} />
            <WordReveal
              words={words}
              dir={dir}
              startFrame={timing.wordsStart}
              staggerFrames={timing.wordStagger}
              variant="fade"
              emphasisColor={theme.accent}
              style={{
                color: theme.text,
                fontFamily: fontStack(theme.display.family),
                fontWeight: theme.display.weight,
                fontSize: quoteSize,
                lineHeight: 1.7,
              }}
            />
            <AccentRule
              startFrame={timing.ruleStart}
              color={theme.accent}
              width={140 * u}
              thickness={6 * u}
              dir={dir}
            />
            {author || source ? (
              <FadeRise startFrame={timing.authorStart} distance={16 * u}>
                {author ? (
                  <div
                    dir={detectDirection(author)}
                    style={{
                      color: theme.accent,
                      fontFamily: fontStack(theme.heading.family),
                      fontWeight: theme.heading.weight,
                      fontSize: 44 * u,
                      lineHeight: 1.4,
                    }}
                  >
                    {author}
                  </div>
                ) : null}
                {source ? (
                  <div
                    dir={detectDirection(source)}
                    style={{
                      marginTop: 6 * u,
                      color: theme.muted,
                      fontFamily: fontStack(theme.body.family),
                      fontWeight: theme.body.weight,
                      fontSize: 32 * u,
                      lineHeight: 1.5,
                    }}
                  >
                    {source}
                  </div>
                ) : null}
              </FadeRise>
            ) : null}
          </div>
        </AbsoluteFill>
      </ExitWrapper>
    </Stage>
  );
};
