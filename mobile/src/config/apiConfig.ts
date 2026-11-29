const LIVE_BACKEND_ORIGIN = 'https://railpulse.rohitj.in';

/**
 * Default backend URL:
 * 1. Uses EXPO_PUBLIC_API_URL if explicitly set.
 * 2. Defaults to the live deployed backend (https://railpulse.rohitj.in) so both
 *    Expo Go and standalone APKs connect to real-time telemetry & ML forecasts.
 */
export function getDefaultBackendOrigin(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.replace(/\/+$/, '');
  }

  return LIVE_BACKEND_ORIGIN;
}

export function toWsOrigin(httpOrigin: string): string {
  const clean = httpOrigin.replace(/\/+$/, '');
  if (clean.startsWith('https://')) {
    return clean.replace('https://', 'wss://');
  }
  if (clean.startsWith('http://')) {
    return clean.replace('http://', 'ws://');
  }
  return `ws://${clean}`;
}

export function formatIstTime(epochSecs: number): string {
  if (!epochSecs || epochSecs <= 0) return '--:--';
  const ist = new Date((epochSecs + 19800) * 1000);
  const hours24 = ist.getUTCHours();
  const mins = ist.getUTCMinutes().toString().padStart(2, '0');
  const ampm = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${mins} ${ampm}`;
}
