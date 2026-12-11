import { Tag } from 'hds-react';
import React, { type JSX } from 'react';
import type TagType from '@/types/TagType';

interface TagsProps {
  tags: Array<TagType>;
  isInteractive?: boolean;
  langAttribute?: { lang?: string };
  insideCard?: boolean;
}

export function Tags({ tags, isInteractive, langAttribute, insideCard }: TagsProps): JSX.Element {
  const typeClass = isInteractive ? 'content-tags__tags--interactive' : 'content-tags__tags--static';

  // When inside a card, use a div instead of a section to avoid duplicating the aria-label description on each card.
  const Element = insideCard ? 'div' : 'section';

  return React.createElement(
    Element,
    {
      className: 'content-tags content-tags--card',
      'aria-label': Drupal.t(
        'Tags',
        {},
        {
          context:
            'Label for screen reader software users explaining that this is a list of tags related to this page.',
        },
      ),
      role: insideCard ? 'group' : undefined, // When inside a card, use role="group" to group the tags together.
    },
    <ul className={`content-tags__tags ${typeClass}`}>
      {tags.map((item: TagType, index: number) => (
        <li
          // Tag labels are not guaranteed to be unique, so the index disambiguates.
          // biome-ignore lint/suspicious/noArrayIndexKey: the list is static and never reordered
          key={`${item.tag}-${index}`}
          className='content-tags__tags__tag'
          {...langAttribute}
        >
          <Tag className={`${item.color ? `content-tags__tags__tag--${item.color}` : ''}`} iconStart={item.iconStart}>
            {item.tag ?? ''}
          </Tag>
        </li>
      ))}
    </ul>,
  );
}

export default Tags;
