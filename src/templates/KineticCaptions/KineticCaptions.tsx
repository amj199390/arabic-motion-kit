import {Audio, Video} from '@remotion/media';
import React, {useMemo} from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {useLayout} from '../../components/layout';
import {resolveMediaSrc} from '../../components/media';
import {Stage} from '../../components/Stage';
import {
  buildCaptionPages,
  findActivePage,
  findActiveWordIndex,
  type CaptionPage,
} from '../../core/captions/pages';
import {msToFrames} from '../../core/timing';
import {fontStack, resolveTheme, type Theme} from '../../theme/themes';
import type {KineticCaptionsProps} from './schema';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const PageView: React.FC<{
  readonly page: CaptionPage;
  readonly theme: Theme;
  readonly mode: KineticCaptionsProps['mode'];
  readonly highlight: KineticCaptionsProps['highlight'];
  readonly fontSize: number;
  readonly shadow: boolean;
}> = ({page, theme, mode, highlight, fontSize, shadow}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const timeMs = (frame / fps) * 1000;
  const startFrame = msToFrames(page.startMs, fps);
  const endFrame = msToFrames(page.endMs, fps);
  const active = findActiveWordIndex(page, timeMs);

  const enter = spring({
    frame: frame - startFrame,
    fps,
    config: {damping: 200},
    durationInFrames: Math.round(0.25 * fps),
  });
  const leave = interpolate(frame, [endFrame - 4, endFrame], [1, 0], clamp);

  return (
    <div
      dir={page.direction}
      lang={page.direction === 'rtl' ? 'ar' : undefined}
      style={{
        textAlign: 'center',
        fontFamily: fontStack(theme.heading.family),
        fontWeight: theme.heading.weight,
        fontSize,
        lineHeight: 1.5,
        color: theme.text,
        // A tight shadow for crisp edges plus a soft one for contrast on bright footage.
        textShadow: shadow
          ? '0 0.02em 0.05em rgba(0, 0, 0, 0.75), 0 0.05em 0.3em rgba(0, 0, 0, 0.6)'
          : undefined,
        opacity: enter * leave,
        scale: String(0.92 + 0.08 * enter),
      }}
    >
      {page.words.map((word, i) => {
        const wordStart = msToFrames(word.startMs, fps);
        const pop = spring({
          frame: frame - wordStart,
          fps,
          config: {damping: 14, stiffness: 180},
          durationInFrames: Math.round(0.3 * fps),
        });
        const isActive = i === active;
        const started = word.startMs <= timeMs;
        const pill = highlight === 'pill' && isActive;
        return (
          <React.Fragment key={`${word.startMs}-${i}`}>
            <span
              dir="auto"
              style={{
                display: 'inline-block',
                // Room for the highlight pill, mostly given back by the negative margin so words stay close.
                padding: '0 0.18em',
                margin: '0 -0.12em',
                borderRadius: '0.22em',
                backgroundColor: pill ? theme.accent : 'transparent',
                color: pill
                  ? theme.onAccent
                  : isActive && highlight === 'color'
                    ? theme.accent
                    : undefined,
                textShadow: pill ? 'none' : undefined,
                opacity: mode === 'reveal' ? (started ? 1 : 0) : started ? 1 : 0.55,
                scale: isActive
                  ? String(0.88 + 0.12 * pop + (highlight === 'color' ? 0.05 : 0))
                  : mode === 'reveal' && started
                    ? String(0.8 + 0.2 * pop)
                    : undefined,
              }}
            >
              {word.text}
            </span>
            {i < page.words.length - 1 ? ' ' : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export const KineticCaptions: React.FC<KineticCaptionsProps> = (props) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {u, isPortrait, isSquare, safe} = useLayout();
  const theme = resolveTheme(props.theme, props.accentColor);
  const pages = useMemo(
    () =>
      buildCaptionPages(props.captions, {
        maxWords: props.maxWordsPerPage,
        maxChars: props.maxCharsPerPage,
      }),
    [props.captions, props.maxWordsPerPage, props.maxCharsPerPage],
  );
  const page = findActivePage(pages, (frame / fps) * 1000);
  const fontSize = (isPortrait ? 84 : isSquare ? 78 : 72) * u;

  const position: React.CSSProperties =
    props.position === 'top'
      ? {justifyContent: 'flex-start', paddingTop: safe.top}
      : props.position === 'center'
        ? {justifyContent: 'center'}
        : {
            justifyContent: 'flex-end',
            paddingBottom: isPortrait ? safe.bottom : safe.bottom + 40 * u,
          };

  const captionsLayer = (
    <AbsoluteFill
      style={{alignItems: 'center', paddingLeft: safe.x, paddingRight: safe.x, ...position}}
    >
      {page ? (
        <PageView
          page={page}
          theme={theme}
          mode={props.mode}
          highlight={props.highlight}
          fontSize={fontSize}
          shadow={props.background !== 'theme'}
        />
      ) : null}
    </AbsoluteFill>
  );

  const audio = props.audioSrc ? <Audio src={resolveMediaSrc(props.audioSrc)} /> : null;

  if (props.background === 'video' && props.videoSrc) {
    return (
      <AbsoluteFill style={{backgroundColor: '#000'}}>
        <Video
          src={resolveMediaSrc(props.videoSrc)}
          objectFit="cover"
          style={{width: '100%', height: '100%'}}
        />
        {audio}
        {captionsLayer}
      </AbsoluteFill>
    );
  }
  if (props.background === 'transparent') {
    return (
      <AbsoluteFill>
        {audio}
        {captionsLayer}
      </AbsoluteFill>
    );
  }
  return (
    <Stage theme={theme} pattern>
      {audio}
      {captionsLayer}
    </Stage>
  );
};
