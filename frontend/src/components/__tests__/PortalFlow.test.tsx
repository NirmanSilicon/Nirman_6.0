import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { resetCameraSessionForTests } from '../../hooks/useCameraStream';
import { useIshiStore } from '../../store/useIshiStore';

describe('PortalFlow integration', () => {
  beforeEach(() => {
    resetCameraSessionForTests();
    useIshiStore.getState().resetSession();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok' }), { status: 200 })
    );
  });

  afterEach(() => {
    resetCameraSessionForTests();
    vi.restoreAllMocks();
  });

  it('opens on govt portal Scanner, keeps camera off until Open Camera, and computes floor batch percentages and charts on Demo Picture', async () => {
    const getUserMediaMock = vi.fn().mockResolvedValue({
      getTracks: () => [{ readyState: 'live', stop: vi.fn() }],
    });
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });

    render(<App />);

    // 1. Lands on Scanner view with camera initially inactive
    expect(useIshiStore.getState().screen).toBe('scanner');
    expect(useIshiStore.getState().cameraActive).toBe(false);
    expect(screen.getByText(/Tomato Ripeness & Harvest Inspection Portal/i)).toBeInTheDocument();
    expect(screen.getAllByText('Criss-Cross Grid').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Slanting Lines').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Polka Dots').length).toBeGreaterThanOrEqual(1);

    // 2. Clicking "Open Camera" activates laptop webcam
    const openCameraButtons = screen.getAllByRole('button', { name: /open camera/i });
    await act(async () => {
      fireEvent.click(openCameraButtons[0]);
    });
    expect(useIshiStore.getState().cameraActive).toBe(true);
    expect(getUserMediaMock).toHaveBeenCalled();
    expect(screen.getByTestId('scanner-media-layer').tagName).toBe('VIDEO');

    // 3. Clicking "Demo Picture" loads the 12-tomato Floor Harvest Batch and calculates exact counts & %
    const demoButtons = screen.getAllByRole('button', { name: /demo picture/i });
    await act(async () => {
      fireEvent.click(demoButtons[0]);
    });

    expect(useIshiStore.getState().demoSandbox).toBe(true);
    const mediaImg = screen.getByTestId('scanner-media-layer') as HTMLImageElement;
    expect(mediaImg.getAttribute('src')).toBe('/samples/floor-harvest.jpg');

    expect(screen.getByText('5 / 12 × 100 = 41.7%')).toBeInTheDocument();
    expect(screen.getByText('4 / 12 × 100 = 33.3%')).toBeInTheDocument();
    expect(screen.getByText('3 / 12 × 100 = 25.0%')).toBeInTheDocument();

    // 4. Demo Preset strip, Vision Check, and Market Goal bars are omitted from the UI
    expect(screen.queryByText(/demo preset/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /deuteranopia/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /local mandi/i })).not.toBeInTheDocument();

    // Interactive pattern filter toggle on Scanner works and exposes Show All
    const ripeFilterBtns = screen.getAllByRole('button', { name: /ripe tomatoes/i });
    fireEvent.click(ripeFilterBtns[0]);
    expect(screen.getByRole('button', { name: /show all/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /show all/i }));

    // 5. Navigating to Harvest Dashboard renders Donut, Bar, 100-unit Waffle Grid, Crate Plan, and CSV Export
    fireEvent.click(screen.getByRole('button', { name: /view chart dashboard/i }));
    expect(useIshiStore.getState().screen).toBe('dashboard');
    expect(screen.getByTestId('dashboard-pie-chart')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-bar-chart')).toBeInTheDocument();
    expect(screen.getByTestId('dashboard-waffle-grid')).toBeInTheDocument();
    expect(screen.getByText('Farmer Crate Sorting & Dispatch Plan')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export csv report/i })).toBeInTheDocument();
    expect(screen.getByText('Scanned Batch Records')).toBeInTheDocument();
    expect(screen.getAllByText('41.7%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('33.3%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('25.0%').length).toBeGreaterThanOrEqual(1);
  });
});
