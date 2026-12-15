import { fireEvent, render, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type TagType from '@/types/TagType';
import SearchMonitor, { type NotificationMethod } from './SearchMonitor';

const texts = {
  tosCheckboxLabel: 'I accept the terms',
  tosLinkText: 'Terms of service',
  tosLinkUrl: 'https://example.com/tos.pdf',
  noSelectionsNotification: 'Please make a selection first.',
};

type HarnessProps = {
  selectionTags?: TagType[];
  enabledNotificationMethods?: NotificationMethod[];
  elasticQuery?: string;
};

function Harness({ selectionTags = [{ tag: 'Culture' }], ...props }: HarnessProps) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref}>
      <SearchMonitor
        apiUrl='/subscribe'
        dialogTargetRef={ref}
        elasticQuery='{"q":1}'
        selectionTags={selectionTags}
        texts={texts}
        {...props}
      />
    </div>
  );
}

const openDialog = (container: HTMLElement) =>
  fireEvent.click(container.querySelector('.hdbt-search__search-monitor__button') as Element);

const fillEmail = (container: HTMLElement, value: string) =>
  fireEvent.change(container.querySelector('#hdbt-search__search-monitor__email') as Element, { target: { value } });

const agreeToTerms = (container: HTMLElement) =>
  fireEvent.click(container.querySelector('#hdbt-search__search-monitor__terms') as Element);

const submit = (container: HTMLElement) =>
  fireEvent.click(container.querySelector('#hdbt-search__search-monitor__submit-button') as Element);

describe('SearchMonitor', () => {
  afterEach(() => vi.restoreAllMocks());

  test('opens the subscription form when the trigger button is clicked', async () => {
    const { container } = render(<Harness />);
    openDialog(container);
    await waitFor(() => expect(container.querySelector('#hdbt-search__search-monitor__email')).not.toBeNull());
    expect(container.querySelector('#hdbt-search__search-monitor__terms')).not.toBeNull();
    expect(container.querySelector('#hdbt-search__search-monitor__submit-button')).not.toBeNull();
  });

  test('shows the no-selections notification when there are no tags', async () => {
    const { container, getByText } = render(<Harness selectionTags={[]} />);
    openDialog(container);
    await waitFor(() => expect(getByText('Please make a selection first.')).toBeTruthy());
  });

  test('renders the selected criteria as tags', async () => {
    const { container, getByText } = render(<Harness selectionTags={[{ tag: 'Culture' }, { tag: 'Sports' }]} />);
    openDialog(container);
    await waitFor(() => expect(getByText('Culture')).toBeTruthy());
    expect(getByText('Sports')).toBeTruthy();
  });

  test('blocks submission and lists validation errors when the form is incomplete', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { container, getByText } = render(<Harness />);
    openDialog(container);
    await waitFor(() => expect(container.querySelector('#hdbt-search__search-monitor__submit-button')).not.toBeNull());
    submit(container);
    await waitFor(() => expect(getByText('Please check these selections')).toBeTruthy());
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('posts the subscription and shows the success view on a valid submit', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchSpy);
    const { container, getByText } = render(<Harness />);
    openDialog(container);
    await waitFor(() => expect(container.querySelector('#hdbt-search__search-monitor__email')).not.toBeNull());
    fillEmail(container, 'user@example.com');
    agreeToTerms(container);
    submit(container);
    await waitFor(() =>
      expect(fetchSpy).toHaveBeenCalledWith('/subscribe', expect.objectContaining({ method: 'POST' })),
    );
    await waitFor(() => expect(getByText('You are almost done subscribing to search alert')).toBeTruthy());
  });

  const submitValidForm = async (container: HTMLElement) => {
    openDialog(container);
    await waitFor(() => expect(container.querySelector('#hdbt-search__search-monitor__email')).not.toBeNull());
    fillEmail(container, 'user@example.com');
    agreeToTerms(container);
    submit(container);
  };

  test.each([
    [400, 'Search alert subscription failed. Please try again.'],
    [500, 'Search alert subscription failed. Please try again.'],
    [429, 'You have tried to subscribe too many times. Please try again later.'],
    [502, 'The search alert service is temporarily unavailable. Please try again later.'],
    [503, 'The search alert service is temporarily unavailable. Please try again later.'],
    [504, 'The search alert service is temporarily unavailable. Please try again later.'],
  ])('shows the message for a %i response', async (status, message) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status })));
    const { container, getByText, queryByText } = render(<Harness />);
    await submitValidForm(container);
    await waitFor(() => expect(getByText(message)).toBeTruthy());
    expect(getByText('Subscription failed')).toBeTruthy();
    expect(queryByText('Please check these selections')).toBeNull();
  });

  test('shows the unavailable message when the request gets no response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    const { container, getByText } = render(<Harness />);
    await submitValidForm(container);
    await waitFor(() =>
      expect(getByText('The search alert service is temporarily unavailable. Please try again later.')).toBeTruthy(),
    );
    expect(container.querySelector('#hdbt-search__search-monitor__submit-button')?.hasAttribute('disabled')).toBe(
      false,
    );
  });

  test('replaces the error of an earlier submit', async () => {
    const fetchSpy = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));
    vi.stubGlobal('fetch', fetchSpy);
    const { container, getByText, queryByText } = render(<Harness />);
    await submitValidForm(container);
    await waitFor(() =>
      expect(getByText('The search alert service is temporarily unavailable. Please try again later.')).toBeTruthy(),
    );
    submit(container);
    await waitFor(() => expect(getByText('Search alert subscription failed. Please try again.')).toBeTruthy());
    expect(queryByText('The search alert service is temporarily unavailable. Please try again later.')).toBeNull();
  });
});
