import type { JSX } from 'react';
import { CardGhost, type CardGhostVariant } from './CardGhost';

export const GhostList = ({
  bordered = false,
  variant,
  count,
  element: Element = 'div',
  modifierClass,
}: {
  bordered?: boolean;
  variant?: CardGhostVariant;
  count: number;
  element?: keyof JSX.IntrinsicElements;
  modifierClass?: string;
}) => (
  <Element aria-live='assertive' aria-atomic='true' className={modifierClass ?? undefined}>
    <div className='visually-hidden'>
      {Drupal.t('Search results are loading', {}, { context: 'React search: results loading' })}
    </div>
    {Array.from({ length: count }, (_, position) => `ghost-${position}`).map((key) => (
      <CardGhost bordered={bordered} variant={variant} key={key} />
    ))}
  </Element>
);
