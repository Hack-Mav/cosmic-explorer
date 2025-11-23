import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Pagination } from './Pagination';

describe('Pagination', () => {
  it('does not render when totalPages is 1 or less', () => {
    const { container } = render(
      <Pagination
        currentPage={1}
        totalPages={1}
        totalResults={10}
        onPageChange={vi.fn()}
      />
    );

    expect(container.firstChild).toBeNull();
  });

  it('renders pagination info correctly', () => {
    render(
      <Pagination
        currentPage={1}
        totalPages={5}
        totalResults={250}
        onPageChange={vi.fn()}
        resultsPerPage={50}
      />
    );

    expect(screen.getByText('Showing 1-50 of 250 results')).toBeInTheDocument();
  });

  it('renders correct pagination info for last page', () => {
    render(
      <Pagination
        currentPage={5}
        totalPages={5}
        totalResults={230}
        onPageChange={vi.fn()}
        resultsPerPage={50}
      />
    );

    expect(screen.getByText('Showing 201-230 of 230 results')).toBeInTheDocument();
  });

  it('calls onPageChange when page number is clicked', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        currentPage={1}
        totalPages={5}
        totalResults={250}
        onPageChange={onPageChange}
      />
    );

    const page3Button = screen.getByText('3');
    fireEvent.click(page3Button);

    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('calls onPageChange when Previous button is clicked', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        currentPage={3}
        totalPages={5}
        totalResults={250}
        onPageChange={onPageChange}
      />
    );

    const previousButton = screen.getByText('Previous');
    fireEvent.click(previousButton);

    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('calls onPageChange when Next button is clicked', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        currentPage={3}
        totalPages={5}
        totalResults={250}
        onPageChange={onPageChange}
      />
    );

    const nextButton = screen.getByText('Next');
    fireEvent.click(nextButton);

    expect(onPageChange).toHaveBeenCalledWith(4);
  });

  it('disables Previous button on first page', () => {
    render(
      <Pagination
        currentPage={1}
        totalPages={5}
        totalResults={250}
        onPageChange={vi.fn()}
      />
    );

    const previousButton = screen.getByText('Previous');
    expect(previousButton).toBeDisabled();
  });

  it('disables Next button on last page', () => {
    render(
      <Pagination
        currentPage={5}
        totalPages={5}
        totalResults={250}
        onPageChange={vi.fn()}
      />
    );

    const nextButton = screen.getByText('Next');
    expect(nextButton).toBeDisabled();
  });

  it('highlights current page', () => {
    render(
      <Pagination
        currentPage={3}
        totalPages={5}
        totalResults={250}
        onPageChange={vi.fn()}
      />
    );

    const page3Button = screen.getByText('3');
    expect(page3Button).toHaveClass('active');
  });

  it('shows ellipsis for large page counts', () => {
    render(
      <Pagination
        currentPage={5}
        totalPages={20}
        totalResults={1000}
        onPageChange={vi.fn()}
      />
    );

    const ellipses = screen.getAllByText('...');
    expect(ellipses.length).toBeGreaterThan(0);
  });

  it('does not call onPageChange when current page is clicked', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        currentPage={3}
        totalPages={5}
        totalResults={250}
        onPageChange={onPageChange}
      />
    );

    const page3Button = screen.getByText('3');
    fireEvent.click(page3Button);

    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('does not call onPageChange when ellipsis is clicked', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        currentPage={10}
        totalPages={20}
        totalResults={1000}
        onPageChange={onPageChange}
      />
    );

    const ellipses = screen.getAllByText('...');
    fireEvent.click(ellipses[0]);

    expect(onPageChange).not.toHaveBeenCalled();
  });
});
