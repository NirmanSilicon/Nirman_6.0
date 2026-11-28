import { useEffect, type MutableRefObject } from 'react';
import type { Map as MapLibreMap } from 'maplibre-gl';
import type { CorridorSnapshot } from '../../types/corridor';
import { updateRouteLineGeometry } from './mapLayers';
import type { MapCameraView } from './mapConstants';

type FreightShadowItem = CorridorSnapshot['phantom_freights'][number];

function getFreightDisplayMetrics(shadow: FreightShadowItem | null | undefined) {
  return {
    accPct: shadow ? Math.round((shadow.freight_probability ?? 0.88) * 100) : 88,
    delayMins: Math.round(shadow?.added_delay_mins ?? shadow?.clearance_eta_mins ?? 14),
  };
}

interface UseCorridorMapEffectsParams {
  mapRef: MutableRefObject<MapLibreMap | null>;
  completedCoords: [number, number][];
  remainingCoords: [number, number][];
  isRescueAvailable: boolean;
  activeMapView: MapCameraView;
  selectedDelayId: string | null;
  setSelectedDelayId: (id: string | null) => void;
  isFreightPopupOpenRef: MutableRefObject<boolean>;
  closeActivePopup: () => void;
  activeFreightShadow: FreightShadowItem | null;
  activeFreightGeom: {
    coords: [number, number][];
    midpoint: [number, number];
  };
  phantomFreights: FreightShadowItem[] | undefined;
  mapReadyTick: number;
}

export function useCorridorMapEffects({
  mapRef,
  completedCoords,
  remainingCoords,
  isRescueAvailable,
  activeMapView,
  selectedDelayId,
  setSelectedDelayId,
  isFreightPopupOpenRef,
  closeActivePopup,
  activeFreightShadow,
  activeFreightGeom,
  phantomFreights,
  mapReadyTick,
}: UseCorridorMapEffectsParams): void {
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    updateRouteLineGeometry(map, completedCoords, remainingCoords);
  }, [mapRef, completedCoords, remainingCoords]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const shouldShowRescue = isRescueAvailable || activeMapView === 'alternative_route';
    const visibility = shouldShowRescue ? 'visible' : 'none';

    ['nh16-highway-casing', 'nh16-highway-line', 'nh16-highway-badge'].forEach((layerId) => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, 'visibility', visibility);
      }
    });
  }, [mapRef, isRescueAvailable, activeMapView, mapReadyTick]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const isFreightSelected = Boolean(
      selectedDelayId === 'cause-2' ||
        selectedDelayId?.includes('FREIGHT') ||
        selectedDelayId?.includes('DRAG') ||
        selectedDelayId?.includes('BLOCK')
    );
    const shouldShowFreight = Boolean(activeFreightShadow);
    const visibility = shouldShowFreight ? 'visible' : 'none';

    if (!shouldShowFreight) {
      if (isFreightSelected) {
        setSelectedDelayId(null);
      }
      if (isFreightPopupOpenRef.current) {
        closeActivePopup();
      }
    }

    ['freight-hazard-casing', 'freight-hazard-core', 'freight-badge-layer'].forEach((layerId) => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, 'visibility', visibility);
      }
    });

    const hazardSource = map.getSource('freight-hazard-source') as any;
    if (hazardSource && typeof hazardSource.setData === 'function') {
      hazardSource.setData(
        shouldShowFreight
          ? {
              type: 'Feature',
              properties: { name: 'Delay Section Ahead' },
              geometry: { type: 'LineString', coordinates: activeFreightGeom.coords },
            }
          : { type: 'FeatureCollection', features: [] }
      );
    }

    const badgeSource = map.getSource('freight-badge-source') as any;
    if (badgeSource && typeof badgeSource.setData === 'function') {
      if (shouldShowFreight && activeFreightShadow) {
        const { accPct, delayMins } = getFreightDisplayMetrics(activeFreightShadow);
        badgeSource.setData({
          type: 'Feature',
          properties: { label: `⚠ Goods Train (${accPct}% acc • +${delayMins}m delay)` },
          geometry: {
            type: 'Point',
            coordinates: activeFreightGeom.midpoint,
          },
        });
      } else {
        badgeSource.setData({ type: 'FeatureCollection', features: [] });
      }
    }
  }, [
    mapRef,
    selectedDelayId,
    setSelectedDelayId,
    isFreightPopupOpenRef,
    closeActivePopup,
    phantomFreights,
    activeMapView,
    activeFreightShadow,
    activeFreightGeom,
    mapReadyTick,
  ]);
}
