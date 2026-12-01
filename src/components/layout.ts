import {useVideoConfig} from 'remotion';

export type SafeArea = {
  readonly top: number;
  readonly bottom: number;
  /** Physical left margin. */
  readonly left: number;
  /** Physical right margin (where Arabic lines start). */
  readonly right: number;
};

export type Layout = {
  readonly width: number;
  readonly height: number;
  readonly isPortrait: boolean;
  readonly isSquare: boolean;
  /** Scale unit: 1 at 1080 px on the short side. Multiply every size by it. */
  readonly u: number;
  /**
   * Margins that keep text clear of platform interfaces.
   * Portrait (Reels, Shorts, TikTok): profile and caption text at the bottom, the
   * search/header bar at the top, and the like/comment/share column on the right.
   */
  readonly safe: SafeArea;
  /** Width available for text between the left and right margins. */
  readonly contentWidth: number;
  /** CSS `padding` shorthand for the safe area. */
  readonly safePadding: string;
};

/** Safe margins at 1080 px on the short side, before scaling. */
export const SAFE_MARGINS = {
  portrait: {top: 250, bottom: 420, left: 80, right: 140},
  square: {top: 100, bottom: 100, left: 100, right: 100},
  landscape: {top: 100, bottom: 100, left: 150, right: 150},
} as const;

export const getLayout = (width: number, height: number): Layout => {
  const isPortrait = height > width;
  const isSquare = width === height;
  const u = Math.min(width, height) / 1080;
  const m = isPortrait
    ? SAFE_MARGINS.portrait
    : isSquare
      ? SAFE_MARGINS.square
      : SAFE_MARGINS.landscape;
  const safe = {top: m.top * u, bottom: m.bottom * u, left: m.left * u, right: m.right * u};
  return {
    width,
    height,
    isPortrait,
    isSquare,
    u,
    safe,
    contentWidth: width - safe.left - safe.right,
    safePadding: `${safe.top}px ${safe.right}px ${safe.bottom}px ${safe.left}px`,
  };
};

export const useLayout = (): Layout => {
  const {width, height} = useVideoConfig();
  return getLayout(width, height);
};
