import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useLayout} from './layout';

/** True when guides were requested: `amk still --guides`, or REMOTION_AMK_GUIDES=1 for the Studio. */
export const guidesEnabled = (): boolean => {
  try {
    return process.env['REMOTION_AMK_GUIDES'] === '1';
  } catch {
    return false;
  }
};

const ZONE = 'rgba(255, 45, 85, 0.28)';
const LINE = 'rgba(255, 45, 85, 0.9)';

/**
 * Shades the margins that platform interfaces cover (or that title-safe rules keep empty),
 * and outlines the safe area. Only drawn when guides are enabled; never part of a normal render.
 */
export const SafeAreaGuides: React.FC = () => {
  const {safe, width, u, isPortrait} = useLayout();
  if (!guidesEnabled()) return null;
  const label: React.CSSProperties = {
    position: 'absolute',
    color: '#fff',
    background: LINE,
    font: `${600} ${22 * u}px/1.3 "IBM Plex Sans Arabic", sans-serif`,
    padding: `${4 * u}px ${10 * u}px`,
    borderRadius: 6 * u,
  };
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{position: 'absolute', left: 0, top: 0, width, height: safe.top, background: ZONE}}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width,
          height: safe.bottom,
          background: ZONE,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: safe.top,
          width: safe.left,
          bottom: safe.bottom,
          background: ZONE,
        }}
      />
      <div
        style={{
          position: 'absolute',
          right: 0,
          top: safe.top,
          width: safe.right,
          bottom: safe.bottom,
          background: ZONE,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: safe.left,
          top: safe.top,
          right: safe.right,
          bottom: safe.bottom,
          border: `${2 * u}px dashed ${LINE}`,
        }}
      />
      <div style={{...label, left: safe.left, top: Math.max(8 * u, safe.top - 44 * u)}}>
        {isPortrait ? 'Safe area · Reels / Shorts / TikTok' : 'Title safe area'}
      </div>
    </AbsoluteFill>
  );
};

/** Wrap a template so the guides can be drawn on top of it. */
export const withSafeAreaGuides = <P extends object>(
  Component: React.ComponentType<P>,
): React.FC<P> => {
  const Wrapped: React.FC<P> = (props) => (
    <>
      <Component {...props} />
      <SafeAreaGuides />
    </>
  );
  Wrapped.displayName = `WithGuides(${Component.displayName ?? Component.name})`;
  return Wrapped;
};
