import { act, render } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import usePopState from './usePopState';

const Harness = ({ onPopState }: { onPopState: (params: URLSearchParams) => void }) => {
  usePopState(onPopState);
  return null;
};

const navigate = (search: string) => {
  window.history.pushState({}, '', `/${search}`);
  window.dispatchEvent(new PopStateEvent('popstate'));
};

describe('usePopState', () => {
  afterEach(() => {
    window.history.replaceState({}, '', '/');
  });

  test('calls the handler with the current search params on popstate', () => {
    const onPopState = vi.fn();
    render(<Harness onPopState={onPopState} />);

    act(() => navigate('?districts=a&districts=b'));

    expect(onPopState).toHaveBeenCalledTimes(1);
    expect(onPopState.mock.calls[0][0].getAll('districts')).toEqual(['a', 'b']);
  });

  test('uses the latest handler without re-subscribing', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(<Harness onPopState={first} />);
    rerender(<Harness onPopState={second} />);

    act(() => navigate('?title=x'));

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  test('removes the listener on unmount', () => {
    const onPopState = vi.fn();
    const { unmount } = render(<Harness onPopState={onPopState} />);
    unmount();

    act(() => navigate('?title=x'));

    expect(onPopState).not.toHaveBeenCalled();
  });
});
