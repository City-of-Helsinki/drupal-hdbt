import { render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { Icon } from './Icon';

describe('Icon', () => {
  test('renders the icon class for the given icon name', () => {
    const { container } = render(<Icon icon='clock' />);
    const span = container.querySelector('span');
    expect(span?.className).toContain('hel-icon--clock');
    expect(span?.getAttribute('aria-hidden')).toBe('true');
  });

  test('appends a custom class name', () => {
    const { container } = render(<Icon icon='clock' className='card__meta__icon' />);
    expect(container.querySelector('span')?.className).toContain('card__meta__icon');
  });

  test('exposes a labelled icon to screen readers as an image', () => {
    const { getByRole } = render(<Icon icon='clock' label='Time' />);
    const icon = getByRole('img', { name: 'Time' });
    expect(icon.className).toContain('hel-icon--clock');
    expect(icon.hasAttribute('aria-hidden')).toBe(false);
  });
});
