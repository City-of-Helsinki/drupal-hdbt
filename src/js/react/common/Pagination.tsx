import { Pagination as HdsPagination } from 'hds-react';
import type { MouseEvent } from 'react';

type PaginationProps = {
  updatePage: (e: MouseEvent<HTMLAnchorElement | HTMLButtonElement>, page: number) => void;
  currentPage: number;
  /**
   * @deprecated Ignored. HDS decides the page window, see siblingCount below.
   */
  pages?: number;
  totalPages: number;
  // Added to the accessible name, e.g. "Pagination: Events", so that
  // multiple paginations on the same page get unique names.
  ariaContext?: string;
};

type HdsLanguage = 'fi' | 'sv' | 'en';
const HDS_LANGUAGES: HdsLanguage[] = ['fi', 'sv', 'en'];

// HDS Pagination has built-in texts only for fi, sv and en, so fall back to
// English on pages in other languages.
const getLanguage = (): HdsLanguage => {
  const language = drupalSettings?.path?.currentLanguage as string | undefined;
  return HDS_LANGUAGES.includes(language as HdsLanguage) ? (language as HdsLanguage) : 'en';
};

export const Pagination = ({ updatePage, currentPage, totalPages, ariaContext }: PaginationProps) => (
  <HdsPagination
    className='hdbt-pagination'
    language={getLanguage()}
    // HDS uses zero-based page indexes, our apps use one-based page numbers.
    pageIndex={currentPage - 1}
    pageCount={totalPages}
    // HDS passes the one-based page number to pageHref.
    pageHref={(page: number) => `?page=${page}`}
    onChange={(e: MouseEvent<HTMLAnchorElement | HTMLButtonElement>, index: number) => updatePage(e, index + 1)}
    paginationAriaLabel={
      ariaContext
        ? Drupal.t('Pagination: @context', { '@context': ariaContext }, { context: 'Pagination aria-label' })
        : Drupal.t('Pagination', {}, { context: 'Pagination aria-label' })
    }
    // One page on each side of the current page. This shows five pages before
    // the ellipsis at the start of the list, like the old hdbt pager did.
    siblingCount={1}
  />
);

export default Pagination;
