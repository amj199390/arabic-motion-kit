import React from 'react';
import {groupBidiRuns} from '../core/arabic/bidi';
import type {Direction} from '../core/arabic/direction';

/**
 * Lays out animated words (inline-blocks) in the correct visual order for mixed text.
 * Runs of words in the other script ("les mots en" inside Arabic, "يوسف العمراني"
 * inside English) are wrapped in one inline-block with their own direction.
 * `renderItem` receives each item and its index in the original (logical) order.
 */
export const BidiWords = <T,>({
  items,
  textOf,
  dir,
  renderItem,
}: {
  readonly items: readonly T[];
  readonly textOf: (item: T) => string;
  readonly dir: Direction;
  readonly renderItem: (item: T, index: number) => React.ReactNode;
}): React.ReactElement => {
  const groups = groupBidiRuns(items, textOf, dir);
  return (
    <>
      {groups.map((group, g) => {
        const words = group.items.map(({item, index}, k) => (
          <React.Fragment key={index}>
            {renderItem(item, index)}
            {k < group.items.length - 1 ? ' ' : null}
          </React.Fragment>
        ));
        return (
          <React.Fragment key={g}>
            {group.direction !== dir && group.items.length > 1 ? (
              <span dir={group.direction} style={{display: 'inline-block'}}>
                {words}
              </span>
            ) : (
              words
            )}
            {g < groups.length - 1 ? ' ' : null}
          </React.Fragment>
        );
      })}
    </>
  );
};
