/**
 * Pair the items of a static list with React keys derived from their content.
 *
 * Items with the same text get a running count suffix, so every key is unique
 * and stays the same between renders without relying on the array index.
 */
export const withContentKeys = <T>(items: T[], getText: (item: T) => string): { key: string; item: T }[] => {
  const seen = new Map<string, number>();

  return items.map((item) => {
    const text = getText(item);
    const count = seen.get(text) ?? 0;
    seen.set(text, count + 1);
    return { key: count ? `${text}#${count}` : text, item };
  });
};
