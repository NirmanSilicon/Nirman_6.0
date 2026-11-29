import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../App';
import { resetCameraSessionForTests } from '../../hooks/useCameraStream';
import { useIshiStore } from '../../store/useIshiStore';

describe('IshiLocal feature integration (Live Scan, Farm Scan, Farm Split)', () => {
  beforeEach(() => {
    resetCameraSessionForTests();
    useIshiStore.getState().resetSession();
  });

  afterEach(() => {
    resetCameraSessionForTests();
    vi.restoreAllMocks();
  });

  it('supports toggling Live Scan when camera is active', async () => {
    const getUserMediaMock = vi.fn().mockResolvedValue({
      getTracks: () => [{ readyState: 'live', stop: vi.fn() }],
    });
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ status: 'ok', engine_available: true }), { status: 200 })
    );

    render(<App />);

    const openCameraButtons = screen.getAllByRole('button', { name: /open camera/i });
    await act(async () => {
      fireEvent.click(openCameraButtons[0]);
    });

    const liveButtons = screen.getAllByRole('button', { name: /live scan/i });
    expect(liveButtons.length).toBeGreaterThanOrEqual(1);

    await act(async () => {
      fireEvent.click(liveButtons[0]);
    });

    expect(screen.getAllByRole('button', { name: /pause live/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Live scanning is running continuously/i)).toBeInTheDocument();
  });

  it('completes Farm Scan -> POST /api/farm/analyze -> Farm Split flow with pattern & weight table', async () => {
    const farmApiResponse = {
      counts: { unripe: 4, nearly_ripe: 10, ripe: 6, uncertain: 1 },
      shares: { unripe: 0.2, nearly_ripe: 0.5, ripe: 0.3 },
      uncertain_share: 0.0476,
      quantities_kg: { unripe: 200, nearly_ripe: 500, ripe: 300 },
      warnings: [],
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/farm/analyze') {
        return new Response(JSON.stringify(farmApiResponse), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ status: 'ok', engine_available: true }), {
        status: 200,
      });
    });

    render(<App />);

    // Navigate to Farm Scan
    const farmScanNavs = screen.getAllByRole('button', { name: /farm scan/i });
    fireEvent.click(farmScanNavs[0]);
    expect(useIshiStore.getState().screen).toBe('farm_scan');
    expect(screen.getByText(/Avoid double counting:/i)).toBeInTheDocument();

    // Load Sample Farm Scan (3 crates, 20 confident + 1 uncertain)
    fireEvent.click(screen.getByRole('button', { name: /sample farm scan/i }));
    expect(screen.getByText(/Captured Crate Photos \(3\)/i)).toBeInTheDocument();

    // Verify weight validation rejects invalid input
    const weightInput = screen.getByLabelText(/total harvest weight \(kg\)/i);
    fireEvent.change(weightInput, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /analyse farm/i }));
    expect(screen.getByText(/Enter a positive harvest weight/i)).toBeInTheDocument();

    // Enter valid weight and submit
    fireEvent.change(weightInput, { target: { value: '1000' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /analyse farm/i }));
    });

    await waitFor(() => {
      expect(useIshiStore.getState().screen).toBe('farm_split');
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/farm/analyze',
      expect.objectContaining({ method: 'POST' })
    );

    // Farm Split screen shows pattern-coded split shares, kg quantities, and uncertain notice
    expect(screen.getAllByText('30.0%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('50.0%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('20.0%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('300.0 kg').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('500.0 kg').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('200.0 kg').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/detections excluded from ripeness percentages below/i)).toBeInTheDocument();
  });
});
