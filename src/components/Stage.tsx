import React from 'react';
import {AbsoluteFill} from 'remotion';
import {readableOn, type Theme} from '../theme/themes';
import {StarPattern} from './StarPattern';

/**
 * Background for every template: base colour, a soft glow, the optional star
 * pattern and a vignette. All static gradients, so they cost almost nothing per frame.
 */
export const Stage: React.FC<{
  readonly theme: Theme;
  readonly transparent?: boolean;
  readonly pattern?: boolean;
  readonly children?: React.ReactNode;
}> = ({theme, transparent = false, pattern = true, children}) => {
  const isLight = readableOn(theme.background) !== '#FFFFFF';
  return (
    <AbsoluteFill style={{backgroundColor: transparent ? undefined : theme.background}}>
      {transparent ? null : (
        <>
          <AbsoluteFill
            style={{
              background: `radial-gradient(110% 85% at 78% 8%, ${theme.backgroundGlow} 0%, transparent 62%)`,
            }}
          />
          {pattern ? <StarPattern theme={theme} /> : null}
          <AbsoluteFill
            style={{
              background: `radial-gradient(ellipse at 50% 45%, transparent 55%, ${
                isLight ? 'rgba(90, 60, 25, 0.14)' : 'rgba(0, 0, 0, 0.42)'
              } 100%)`,
            }}
          />
        </>
      )}
      {children}
    </AbsoluteFill>
  );
};
