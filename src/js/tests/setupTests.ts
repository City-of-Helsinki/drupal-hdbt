/// <reference types="vitest/jsdom" />
import { vi } from 'vitest';

// Interpolate Drupal.t placeholders (e.g. "@date") with the provided args.
const interpolate = (template: string, args?: Record<string, string | number>) => {
  if (!args) {
    return template;
  }
  return Object.entries(args).reduce((acc, [key, value]) => acc.replaceAll(key, String(value)), template);
};

// Stub the global Drupal.t used throughout the React components.
// Signature mirrors src/js/types/drupal.d.ts: t(str, options?, context?).
const Drupal = {
  t: (key: string, args?: Record<string, string | number>, _context?: object) => interpolate(key, args),
  formatPlural: (
    count: string | number,
    singular: string,
    plural: string,
    args?: Record<string, string | number>,
    _context?: object,
  ) => interpolate(Number(count) === 1 ? singular : plural, { '@count': count, ...args }),
};
vi.stubGlobal('Drupal', Drupal);

// Minimal drupalSettings the React apps read from.
const drupalSettings = {
  path: { currentLanguage: 'en' },
  helfi_react_search: {
    sentry_dsn_react: '',
    elastic_proxy_url: '',
  },
  helfi_events: { data: {} },
};
vi.stubGlobal('drupalSettings', drupalSettings);

// HDS produces css parsing errors with jsdom. We don't really care about these.
jsdom.virtualConsole.removeAllListeners('jsdomError');

window.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
};

if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {};
}

// jsdom does not know the <search> element yet and creates it as an
// HTMLUnknownElement, so React warns that the tag is unrecognised. Browsers
// create it as a plain HTMLElement, so make jsdom's instances report as one.
const createElement = Document.prototype.createElement;
Document.prototype.createElement = function (this: Document, tagName: string, options?: ElementCreationOptions) {
  const element = createElement.call(this, tagName, options);
  if (tagName.toLowerCase() === 'search') {
    Object.defineProperty(element, Symbol.toStringTag, { value: 'HTMLElement' });
  }
  return element;
} as typeof Document.prototype.createElement;
