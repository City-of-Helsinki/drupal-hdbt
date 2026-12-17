import { describe, expect, test } from 'vitest';
import { withContentKeys } from './ContentKeys';

describe('withContentKeys', () => {
  test('uses the text as the key', () => {
    expect(withContentKeys(['a', 'b'], (text) => text)).toEqual([
      { key: 'a', item: 'a' },
      { key: 'b', item: 'b' },
    ]);
  });

  test('gives repeated and empty texts unique keys', () => {
    const keys = withContentKeys(['a', '', 'a', '', 'a'], (text) => text).map(({ key }) => key);
    expect(keys).toEqual(['a', '', 'a#1', '#1', 'a#2']);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
