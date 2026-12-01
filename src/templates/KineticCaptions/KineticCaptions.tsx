import {Audio, Video} from '@remotion/media';
import React, {useMemo} from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {useLayout} from '../../components/layout';
import {resolveMediaSrc} from '../../components/media';
import {BidiWords} from '../../components/BidiWords';
import {Stage} from '../../components/Stage';
import {firstStrongDirection, type Direction} from '../../core/arabic/direction';
import {
  buildCaptionPages,
  findActivePage,
  findActiveWordIndex,
  type CaptionPage,
  type PageWord,
} from '../../core/captions/pages';
import {msToFrames} from '../../core/timing';
import {fontStack, resolveTheme, withFontsFor, type Theme} from '../../theme/themes';
import type {CaptionStyle, KineticCaptionsProps} from './schema';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Words not yet spoken are dimmed in every style except `reveal`, where they are hidden. */
const FUTURE_OPACITY = 0.5;

type WordState = 'future' | 'active' | 'past';

const CaptionWord: React.FC<{
  readonly word: PageWord;
  readonly state: WordState;
  readonly captionStyle: CaptionStyle;
  readonly theme: Theme;
  readonly dir: Direction;
}> = ({word, state, captionStyle, theme, dir}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const timeMs = (frame / fps) * 1000;
  const wordStart = msToFrames(word.startMs, fps);
  const pop = spring({
    frame: frame - wordStart,
    fps,
    config: {damping: 14, stiffness: 180},
    durationInFrames: Math.round(0.3 * fps),
  });
  // How far through its own duration the word is: drives the karaoke fill.
  const progress =
    state === 'past'
      ? 1
      : state === 'future'
        ? 0
        : interpolate(
            timeMs,
            [word.startMs, Math.max(word.startMs + 1, word.endMs)],
            [0, 1],
            clamp,
          );
  const active = state === 'active';
  // A French word inside an Arabic page fills and underlines from its own reading side.
  const wordDir = firstStrongDirection(word.text) ?? dir;

  const base: React.CSSProperties = {
    position: 'relative',
    display: 'inline-block',
    // Room for the pill, mostly given back by the negative margin so words stay close.
    padding: '0 0.18em',
    margin: '0 -0.12em',
    borderRadius: '0.22em',
    opacity: state === 'future' ? (captionStyle === 'reveal' ? 0 : FUTURE_OPACITY) : 1,
  };

  switch (captionStyle) {
    case 'pill':
      Object.assign(base, {
        backgroundColor: active ? theme.accent : 'transparent',
        color: active ? theme.onAccent : undefined,
        textShadow: active ? 'none' : undefined,
        scale: active ? String(0.88 + 0.12 * pop) : undefined,
      });
      break;
    case 'color':
    case 'boxed':
      Object.assign(base, {
        color: active ? theme.accent : undefined,
        scale: active ? String(0.93 + 0.12 * pop) : undefined,
      });
      break;
    case 'reveal':
      Object.assign(base, {
        color: active ? theme.accent : undefined,
        scale: state === 'future' ? undefined : String(0.8 + 0.2 * pop),
      });
      break;
    case 'underline':
    case 'karaoke':
      break;
  }

  // Clip from the side where reading starts: right for Arabic, left for Latin.
  const fillClip =
    wordDir === 'rtl'
      ? `inset(-60% -20% -60% ${(1 - progress) * 100}%)`
      : `inset(-60% ${(1 - progress) * 100}% -60% -20%)`;

  return (
    <span dir="auto" style={base}>
      {word.text}
      {captionStyle === 'karaoke' && progress > 0 ? (
        <span
          aria-hidden
          dir="auto"
          style={{
            position: 'absolute',
            inset: 0,
            padding: '0 0.18em',
            color: theme.accent,
            clipPath: fillClip,
          }}
        >
          {word.text}
        </span>
      ) : null}
      {captionStyle === 'underline' && active ? (
        <span
          aria-hidden
          style={{
            position: 'absolute',
            left: '0.18em',
            right: '0.18em',
            bottom: '0.14em',
            height: '0.09em',
            borderRadius: '0.09em',
            backgroundColor: theme.accent,
            transformOrigin: wordDir === 'rtl' ? 'right center' : 'left center',
            scale: `${spring({frame: frame - wordStart, fps, config: {damping: 200}, durationInFrames: Math.round(0.2 * fps)})} 1`,
          }}
        />
      ) : null}
    </span>
  );
};

const PageView: React.FC<{
  readonly page: CaptionPage;
  readonly theme: Theme;
  readonly captionStyle: CaptionStyle;
  readonly fontSize: number;
  readonly shadow: boolean;
}> = ({page, theme, captionStyle, fontSize, shadow}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const timeMs = (frame / fps) * 1000;
  const startFrame = msToFrames(page.startMs, fps);
  const endFrame = msToFrames(page.endMs, fps);
  const active = findActiveWordIndex(page, timeMs);

  // Visible from its very first frame (half opacity), fully in after 3 frames, so captions are never late.
  const enter = interpolate(frame - startFrame, [0, 3], [0.5, 1], clamp);
  const grow = spring({
    frame: frame - startFrame,
    fps,
    config: {damping: 200},
    durationInFrames: Math.round(0.25 * fps),
  });
  const leave = interpolate(frame, [endFrame - 3, endFrame], [1, 0], clamp);
  const boxed = captionStyle === 'boxed';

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
        textShadow:
          shadow && !boxed
            ? '0 0.02em 0.05em rgba(0, 0, 0, 0.75), 0 0.05em 0.3em rgba(0, 0, 0, 0.6)'
            : undefined,
        backgroundColor: boxed
          ? `color-mix(in srgb, ${theme.surface} 86%, transparent)`
          : undefined,
        padding: boxed ? '0.12em 0.5em' : undefined,
        borderRadius: boxed ? '0.3em' : undefined,
        boxShadow: boxed ? '0 0.1em 0.4em rgba(0, 0, 0, 0.25)' : undefined,
        opacity: (captionStyle === 'reveal' ? 1 : enter) * leave,
        scale: String(0.94 + 0.06 * grow),
      }}
    >
      <BidiWords
        items={page.words}
        textOf={(w) => w.text}
        dir={page.direction}
        renderItem={(word, i) => (
          <CaptionWord
            word={word}
            state={i < active ? 'past' : i === active ? 'active' : 'future'}
            captionStyle={captionStyle}
            theme={theme}
            dir={page.direction}
          />
        )}
      />
    </div>
  );
};

export const KineticCaptions: React.FC<KineticCaptionsProps> = (props) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {u, isPortrait, isSquare, safe} = useLayout();
  const theme = useMemo(
    () =>
      withFontsFor(
        resolveTheme(props.theme, props.accentColor),
        props.captions.map((c) => c.text),
      ),
    [props.theme, props.accentColor, props.captions],
  );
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
      style={{alignItems: 'center', paddingLeft: safe.left, paddingRight: safe.right, ...position}}
    >
      {page ? (
        <PageView
          page={page}
          theme={theme}
          captionStyle={props.style}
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
