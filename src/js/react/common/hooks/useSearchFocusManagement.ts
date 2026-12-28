import { useCallback, useEffect, useEffectEvent, useRef } from 'react';

// Don't steal focus/scroll while a date range (or other) filter dialog is open.
// Note: HDS Select/Combobox keeps role="dialog" in the DOM always (toggled via CSS
// class), so we match the Collapsible-specific class instead.
const isFilterDialogOpen = () => Boolean(document.querySelector('.collapsible__children[role="dialog"]'));

const shouldSkipFocus = (deferSearchFocus: boolean) => deferSearchFocus || isFilterDialogOpen();

// Move focus (and optionally scroll) to a results/ghost heading.
const focusHeading = (node: HTMLElement | null, scroll: boolean) => {
  if (!node) {
    return;
  }
  node.setAttribute('tabindex', '-1');
  node.focus({ preventScroll: true });
  if (scroll) {
    node.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
};

// Focus/scroll behaviour shared by search results lists (keepPreviousData: true).
// - Initial page load: no focus, no scroll.
// - New search / pager click: ghost cards "Searching for results..." heading focus, scroll to the heading.
// - Results arrive after ghost cards: focus to results heading, no scroll.
// - Resubmitting an unchanged query (hit from cache, no ghosts): focus and scroll to results heading.
// - Pager click: the first result of the requested page takes focus instead of the
//   results heading. Put resultsListRef on the result list and call onPageChange
//   from the pager handler.
const useSearchFocusManagement = <Trigger>(
  isValidating: boolean,
  queryString: string,
  // Only compared by identity, so any response shape works.
  data: unknown,
  error: unknown,
  trigger: Trigger,
  // Set to false when the component has no automatic initial fetch (for example the
  // AI assisted site-search).
  suppressInitialLoad = true,
  // Allows deferring the focus functionality for any reason
  deferSearchFocus = false,
) => {
  const scrollTarget = useRef<HTMLDivElement>(null);
  const loadingHeaderRef = useRef<HTMLHeadingElement>(null);
  const resultsListRef = useRef<HTMLDivElement>(null);
  const lastDataKeyRef = useRef<string | null>(null);
  const wasSearchingRef = useRef(false);
  const skipResultsFocusRef = useRef(false);
  const pagerFocusPendingRef = useRef(false);
  const initialLoadDoneRef = useRef(!suppressInitialLoad);
  const hadGhostCardsRef = useRef(false);
  // Track suppression to prevent early focus hijack.
  const triggerFiredOnceRef = useRef(!suppressInitialLoad);
  const lastKeyDataRef = useRef<unknown>(undefined);
  // Set when the user starts a search (the trigger changes). Fetches without
  // it, such as SWR revalidating cached data when the results list remounts,
  // must not move focus.
  const searchTriggeredRef = useRef(!suppressInitialLoad);
  const lastTriggerRef = useRef(trigger);

  // Declared before the other effects so they see the flag in the same render
  // in which the trigger changes.
  useEffect(() => {
    if (trigger !== lastTriggerRef.current) {
      lastTriggerRef.current = trigger;
      searchTriggeredRef.current = true;
      // A new search after a finished page change: focus the results heading
      // again. In site search, nothing else resets the flag after a page change.
      if (!pagerFocusPendingRef.current) {
        skipResultsFocusRef.current = false;
      }
    }
  }, [trigger]);

  const onPageChange = useCallback(() => {
    pagerFocusPendingRef.current = true;
    skipResultsFocusRef.current = true;
  }, []);

  const triggerFocus = useCallback(
    (callable: () => void) => {
      if (shouldSkipFocus(deferSearchFocus)) {
        return;
      }

      callable();
    },
    [deferSearchFocus],
  );

  // Only show ghost cards when the result is not served from cache. A cached result updates
  // data immediately, so the data changes at the same time as the search key.
  // A real fetch keeps the old data unchanged until the response arrives.
  const isLoadingNewSearch = isValidating && queryString !== lastDataKeyRef.current && data === lastKeyDataRef.current;
  const isSearching = (isValidating && data === undefined && !error) || isLoadingNewSearch;

  // When ghost cards appear (not initial load):
  // scroll to and focus the ghost heading, and mark that ghost cards were shown.
  useEffect(() => {
    if (!isSearching || !initialLoadDoneRef.current || !searchTriggeredRef.current) {
      return;
    }
    hadGhostCardsRef.current = true;
    triggerFocus(() => focusHeading(loadingHeaderRef.current, true));
  }, [isSearching, triggerFocus]);

  // When a search completes (isValidating false → true → false cycle):
  // focus the results heading. Skip on initial page load. Skip scroll if ghost
  // cards already scrolled the top. Yield to useScrollToFirstItem for pager.
  // Also keeps lastDataKeyRef in sync for cache-hit detection below.
  useEffect(() => {
    if (isValidating) {
      if (initialLoadDoneRef.current && searchTriggeredRef.current) {
        wasSearchingRef.current = true;
      }
    } else {
      lastDataKeyRef.current = queryString;
      lastKeyDataRef.current = data;
      if (data !== undefined || error) {
        initialLoadDoneRef.current = true;
      }
      if (wasSearchingRef.current) {
        // Stay armed while a filter is open: the focus fires once it closes.
        if (shouldSkipFocus(deferSearchFocus)) {
          return;
        }
        wasSearchingRef.current = false;
        searchTriggeredRef.current = false;
        if (skipResultsFocusRef.current) {
          skipResultsFocusRef.current = false;
          return;
        }
        focusHeading(scrollTarget.current, !hadGhostCardsRef.current);
        hadGhostCardsRef.current = false;
      }
    }
  }, [isValidating, queryString, error, data, deferSearchFocus]);

  // When the user submits the same search again, the query hasn't changed so no
  // new network request is made and no ghost cards appear — focus the results
  // heading directly instead.
  // Skipped rather than deferred while a filter is open: this effect keys off the
  // trigger, so re-running it on close would focus after a plain open/close too.
  // The effect event reads the latest query and data without making them
  // dependencies, so only a trigger change runs it. The trigger is passed in
  // to make it the effect's dependency; the event itself doesn't need it.
  const onTrigger = useEffectEvent((_trigger: Trigger) => {
    if (!triggerFiredOnceRef.current) {
      triggerFiredOnceRef.current = true;
      return;
    }
    if (!initialLoadDoneRef.current || queryString !== lastDataKeyRef.current || data === undefined) {
      return;
    }
    if (skipResultsFocusRef.current) {
      return;
    }
    searchTriggeredRef.current = false;
    triggerFocus(() => focusHeading(scrollTarget.current, true));
  });

  useEffect(() => {
    onTrigger(trigger);
  }, [trigger]);

  useEffect(() => {
    if (!pagerFocusPendingRef.current || isValidating) {
      return;
    }

    // Focus the title link of the first card, or the title itself when it isn't
    // a link. Other links in the card are skipped. Lists without cards fall back to
    // their first link.
    const firstCard = resultsListRef.current?.querySelector<HTMLElement>('.card');
    const target = firstCard
      ? (firstCard.querySelector<HTMLElement>('.card__title a') ?? firstCard.querySelector<HTMLElement>('.card__title'))
      : resultsListRef.current?.querySelector<HTMLElement>('a');

    if (!target) {
      return;
    }

    triggerFocus(() => {
      pagerFocusPendingRef.current = false;
      if (target.tagName !== 'A') {
        target.setAttribute('tabindex', '-1');
      }
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  return { scrollTarget, loadingHeaderRef, resultsListRef, onPageChange, isSearching };
};

export default useSearchFocusManagement;
