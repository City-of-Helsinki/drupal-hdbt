import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import Pagination from './Pagination';

const getPageNumbers = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('ul li a, ul li [aria-current="page"]')).map((el) => el.textContent);

describe('Pagination', () => {
  test('marks the current page as active', () => {
    const { container } = render(<Pagination updatePage={vi.fn()} currentPage={3} pages={5} totalPages={10} />);
    expect(container.querySelector('[aria-current="page"]')?.textContent).toBe('3');
  });

  test('renders the window of page links around the current page', () => {
    const { container } = render(<Pagination updatePage={vi.fn()} currentPage={3} pages={5} totalPages={10} />);
    expect(getPageNumbers(container)).toEqual(['1', '2', '3', '4', '5', '10']);
  });

  test('shows a shortcut to the last page with an ellipsis when it is out of range', () => {
    const { container } = render(<Pagination updatePage={vi.fn()} currentPage={3} pages={5} totalPages={10} />);
    expect(screen.getByText('...')).toBeTruthy();
    const numbers = getPageNumbers(container);
    expect(numbers[numbers.length - 1]).toBe('10');
  });

  test('links pages to their one-based page number', () => {
    render(<Pagination updatePage={vi.fn()} currentPage={3} pages={5} totalPages={10} />);
    expect(screen.getByText('5').getAttribute('href')).toBe('?page=5');
  });

  test('uses the aria context in the accessible name', () => {
    render(<Pagination updatePage={vi.fn()} currentPage={1} pages={5} totalPages={10} ariaContext='Events' />);
    expect(screen.getByRole('navigation', { name: 'Pagination: Events' })).toBeTruthy();
  });

  test('calls updatePage with the previous page when the prev button is clicked', () => {
    const updatePage = vi.fn();
    render(<Pagination updatePage={updatePage} currentPage={3} pages={5} totalPages={10} />);
    fireEvent.click(screen.getByRole('button', { name: /Previous/ }));
    expect(updatePage).toHaveBeenCalledWith(expect.anything(), 2);
  });

  test('calls updatePage with the next page when the next button is clicked', () => {
    const updatePage = vi.fn();
    render(<Pagination updatePage={updatePage} currentPage={3} pages={5} totalPages={10} />);
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    expect(updatePage).toHaveBeenCalledWith(expect.anything(), 4);
  });

  test('calls updatePage with the clicked page number', () => {
    const updatePage = vi.fn();
    render(<Pagination updatePage={updatePage} currentPage={3} pages={5} totalPages={10} />);
    fireEvent.click(screen.getByText('5'));
    expect(updatePage).toHaveBeenCalledWith(expect.anything(), 5);
  });

  test('disables the prev button on the first page', () => {
    render(<Pagination updatePage={vi.fn()} currentPage={1} pages={5} totalPages={10} />);
    expect((screen.getByRole('button', { name: /Previous/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  test('disables the next button on the last page', () => {
    render(<Pagination updatePage={vi.fn()} currentPage={10} pages={5} totalPages={10} />);
    expect((screen.getByRole('button', { name: /Next/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});
