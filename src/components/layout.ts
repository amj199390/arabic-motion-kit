import {useVideoConfig} from 'remotion';

export type Layout = {
  readonly width: number;
  readonly height: number;
  readonly isPortrait: boolean;
  readonly isSquare: boolean;
  /** Scale unit: 1 at 1080 px on the short side. Multiply every size by it. */
  readonly u: number;
  /** Safe margins. Portrait keeps clear of the UI that Reels, Shorts and TikTok draw on top. */
  readonly safe: {readonly x: number; readonly top: number; readonly bottom: number};
};

export const getLayout = (width: number, height: number): Layout => {
  const isPortrait = height > width;
  const isSquare = width === height;
  const u = Math.min(width, height) / 1080;
  const safe = isPortrait
    ? {x: 90 * u, top: 250 * u, bottom: 420 * u}
    : isSquare
      ? {x: 100 * u, top: 100 * u, bottom: 100 * u}
      : {x: 150 * u, top: 100 * u, bottom: 100 * u};
  return {width, height, isPortrait, isSquare, u, safe};
};

export const useLayout = (): Layout => {
  const {width, height} = useVideoConfig();
  return getLayout(width, height);
};
