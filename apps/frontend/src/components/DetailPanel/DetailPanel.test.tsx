import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import DetailPanel from './DetailPanel';

describe('DetailPanel', () => {
  it('renders nothing when objectId is null', () => {
    const { container } = render(<DetailPanel objectId={null} onClose={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders panel with object details when objectId is provided', () => {
    render(<DetailPanel objectId="moon" onClose={vi.fn()} />);

    expect(screen.getByText('Object Details')).toBeInTheDocument();
    expect(screen.getByText('Moon')).toBeInTheDocument();
  });

  it('displays all tab buttons', () => {
    render(<DetailPanel objectId="moon" onClose={vi.fn()} />);

    expect(screen.getByText('Overview')).toBeInTheDocument();
    expect(screen.getByText('Physical')).toBeInTheDocument();
    expect(screen.getByText('Orbital')).toBeInTheDocument();
    expect(screen.getByText('Composition')).toBeInTheDocument();
    expect(screen.getByText('Discovery')).toBeInTheDocument();
  });

  it('shows overview tab content by default', () => {
    render(<DetailPanel objectId="moon" onClose={vi.fn()} />);

    expect(screen.getByText('Natural Satellite')).toBeInTheDocument();
  });

  it('switches to physical tab when clicked', () => {
    render(<DetailPanel objectId="moon" onClose={vi.fn()} />);

    const physicalTab = screen.getByText('Physical');
    fireEvent.click(physicalTab);

    expect(screen.getByText('Physical Properties')).toBeInTheDocument();
  });

  it('switches to orbital tab when clicked', () => {
    render(<DetailPanel objectId="moon" onClose={vi.fn()} />);

    const orbitalTab = screen.getByText('Orbital');
    fireEvent.click(orbitalTab);

    expect(screen.getByText('Orbital Data')).toBeInTheDocument();
  });

  it('switches to composition tab when clicked', () => {
    render(<DetailPanel objectId="moon" onClose={vi.fn()} />);

    const compositionTab = screen.getByText('Composition');
    fireEvent.click(compositionTab);

    expect(screen.getByText('Chemical Composition')).toBeInTheDocument();
  });

  it('switches to discovery tab when clicked', () => {
    render(<DetailPanel objectId="moon" onClose={vi.fn()} />);

    const discoveryTab = screen.getByText('Discovery');
    fireEvent.click(discoveryTab);

    expect(screen.getByText('Discovery Information')).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn();
    render(<DetailPanel objectId="moon" onClose={onClose} />);

    const closeButton = screen.getByTitle('Close');
    fireEvent.click(closeButton);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('displays physical properties for moon', () => {
    render(<DetailPanel objectId="moon" onClose={vi.fn()} />);

    const physicalTab = screen.getByText('Physical');
    fireEvent.click(physicalTab);

    expect(screen.getByText(/Mass:/)).toBeInTheDocument();
    expect(screen.getByText(/Radius:/)).toBeInTheDocument();
    expect(screen.getByText(/Density:/)).toBeInTheDocument();
  });

  it('displays orbital data for moon', () => {
    render(<DetailPanel objectId="moon" onClose={vi.fn()} />);

    const orbitalTab = screen.getByText('Orbital');
    fireEvent.click(orbitalTab);

    expect(screen.getByText(/Semi Major Axis:/)).toBeInTheDocument();
    expect(screen.getByText(/Eccentricity:/)).toBeInTheDocument();
  });

  it('handles unknown object gracefully', () => {
    render(<DetailPanel objectId="unknown-object" onClose={vi.fn()} />);

    expect(screen.getByText('Unknown-object')).toBeInTheDocument();
    expect(screen.getByText('Unknown')).toBeInTheDocument();
  });
});
