// Google Maps Type Declarations
// This file provides TypeScript types for the Google Maps JavaScript API

declare namespace google {
  namespace maps {
    class Map {
      constructor(mapDiv: HTMLElement, opts?: MapOptions);
      setCenter(latLng: LatLng | LatLngLiteral): void;
      setZoom(zoom: number): void;
    }

    interface MapOptions {
      center?: LatLng | LatLngLiteral;
      zoom?: number;
      mapTypeControl?: boolean;
      streetViewControl?: boolean;
      fullscreenControl?: boolean;
      styles?: MapTypeStyle[];
    }

    interface LatLngLiteral {
      lat: number;
      lng: number;
    }

    class LatLng {
      constructor(lat: number, lng: number);
      lat(): number;
      lng(): number;
    }

    class Marker {
      constructor(opts?: MarkerOptions);
      setMap(map: Map | null): void;
    }

    interface MarkerOptions {
      position?: LatLng | LatLngLiteral;
      map?: Map;
      title?: string;
      label?: MarkerLabel;
      icon?: MarkerIcon | Symbol;
    }

    interface MarkerLabel {
      text: string;
      color?: string;
      fontWeight?: string;
    }

    interface MarkerIcon {
      path: SymbolPath;
      scale?: number;
      fillColor?: string;
      fillOpacity?: number;
      strokeColor?: string;
      strokeWeight?: number;
    }

    enum SymbolPath {
      CIRCLE = 0,
      FORWARD_CLOSED_ARROW = 1,
      FORWARD_OPEN_ARROW = 2,
      BACKWARD_CLOSED_ARROW = 3,
      BACKWARD_OPEN_ARROW = 4,
    }

    class Geocoder {
      constructor();
      geocode(request: GeocoderRequest, callback: (results: GeocoderResult[], status: GeocoderStatus) => void): void;
    }

    interface GeocoderRequest {
      address?: string;
      location?: LatLng | LatLngLiteral;
      placeId?: string;
      bounds?: LatLngBounds;
      componentRestrictions?: GeocoderComponentRestrictions;
      region?: string;
    }

    interface GeocoderResult {
      formatted_address: string;
      geometry: GeocoderGeometry;
      place_id: string;
      address_components: GeocoderAddressComponent[];
    }

    interface GeocoderGeometry {
      location: LatLng;
      viewport: LatLngBounds;
    }

    interface GeocoderAddressComponent {
      long_name: string;
      short_name: string;
      types: string[];
    }

    type GeocoderStatus = "OK" | "ZERO_RESULTS" | "OVER_QUERY_LIMIT" | "REQUEST_DENIED" | "INVALID_REQUEST" | "UNKNOWN_ERROR" | "ERROR";

    class DirectionsService {
      constructor();
      route(request: DirectionsRequest, callback: (result: DirectionsResult | null, status: DirectionsStatus) => void): void;
    }

    interface DirectionsRequest {
      origin: LatLng | LatLngLiteral | string;
      destination: LatLng | LatLngLiteral | string;
      travelMode: TravelMode;
      waypoints?: DirectionsWaypoint[];
      optimizeWaypoints?: boolean;
      provideRouteAlternatives?: boolean;
      avoidHighways?: boolean;
      avoidTolls?: boolean;
      region?: string;
    }

    interface DirectionsWaypoint {
      location: LatLng | LatLngLiteral | string;
      stopover?: boolean;
    }

    type TravelMode = "DRIVING" | "WALKING" | "BICYCLING" | "TRANSIT";

    enum TravelModeEnum {
      DRIVING = "DRIVING",
      WALKING = "WALKING",
      BICYCLING = "BICYCLING",
      TRANSIT = "TRANSIT",
    }

    type DirectionsStatus = "OK" | "NOT_FOUND" | "ZERO_RESULTS" | "MAX_WAYPOINTS_EXCEEDED" | "MAX_ROUTE_LENGTH_EXCEEDED" | "INVALID_REQUEST" | "OVER_QUERY_LIMIT" | "REQUEST_DENIED" | "UNKNOWN_ERROR";

    interface DirectionsResult {
      routes: DirectionsRoute[];
    }

    interface DirectionsRoute {
      legs: DirectionsLeg[];
      overview_path: LatLng[];
      overview_polyline: string;
      bounds: LatLngBounds;
      copyrights: string;
      warnings: string[];
      fare: DirectionsFare | null;
    }

    interface DirectionsLeg {
      start_location: LatLng;
      end_location: LatLng;
      start_address: string;
      end_address: string;
      distance: Distance | null;
      duration: Duration | null;
      duration_in_traffic: Duration | null;
      arrival_time: Time | null;
      departure_time: Time | null;
      steps: DirectionsStep[];
      via_waypoints: LatLng[];
    }

    interface Distance {
      value: number;
      text: string;
    }

    interface Duration {
      value: number;
      text: string;
    }

    interface Time {
      value: number;
      text: string;
      time_zone: string;
    }

    interface DirectionsStep {
      instructions: string;
      distance: Distance;
      duration: Duration;
      start_location: LatLng;
      end_location: LatLng;
      path: LatLng[];
      transit: TransitDetails | null;
      travel_mode: TravelMode;
    }

    interface TransitDetails {
      arrival_stop: TransitStop;
      departure_stop: TransitStop;
      arrival_time: Time;
      departure_time: Time;
      headsign: string;
      headway: number;
      line: TransitLine;
      num_stops: number;
    }

    interface TransitStop {
      location: LatLng;
      name: string;
    }

    interface TransitLine {
      name: string;
      short_name: string;
      color: string;
      agencies: TransitAgency[];
      vehicle: TransitVehicle;
      url: string;
      icon: string;
    }

    interface TransitAgency {
      name: string;
      url: string;
      phone: string;
    }

    interface TransitVehicle {
      name: string;
      type: string;
      icon: string;
      local_icon: string;
    }

    interface DirectionsFare {
      value: number;
      currency: string;
      text: string;
    }

    class DirectionsRenderer {
      constructor(opts?: DirectionsRendererOptions);
      setMap(map: Map | null): void;
      setDirections(directions: DirectionsResult): void;
    }

    interface DirectionsRendererOptions {
      map?: Map;
      directions?: DirectionsResult;
      suppressMarkers?: boolean;
      polylineOptions?: PolylineOptions;
      markerOptions?: MarkerOptions;
    }

    class Polyline {
      constructor(opts?: PolylineOptions);
      setMap(map: Map | null): void;
    }

    interface PolylineOptions {
      path?: (LatLng | LatLngLiteral)[];
      strokeColor?: string;
      strokeOpacity?: number;
      strokeWeight?: number;
      editable?: boolean;
      draggable?: boolean;
      visible?: boolean;
      geodesic?: boolean;
      icons?: IconSequence[];
    }

    interface IconSequence {
      icon: Symbol;
      offset: string;
      repeat: string;
    }

    interface Symbol {
      path: SymbolPath | string;
      anchor?: Point;
      fillColor?: string;
      fillOpacity?: number;
      rotation?: number;
      scale?: number;
      strokeColor?: string;
      strokeOpacity?: number;
      strokeWeight?: number;
    }

    interface Point {
      x: number;
      y: number;
    }

    class LatLngBounds {
      constructor(sw?: LatLng | LatLngLiteral, ne?: LatLng | LatLngLiteral);
      extend(point: LatLng | LatLngLiteral): LatLngBounds;
      getCenter(): LatLng;
      getNorthEast(): LatLng;
      getSouthWest(): LatLng;
      isEmpty(): boolean;
    }

    interface MapTypeStyle {
      featureType?: string;
      elementType?: string;
      stylers?: MapTypeStyler[];
    }

    interface MapTypeStyler {
      hue?: string;
      lightness?: number;
      saturation?: number;
      gamma?: number;
      invert_lightness?: boolean;
      visibility?: string;
      color?: string;
      weight?: number;
    }

    interface GeocoderComponentRestrictions {
      country?: string | string[];
      administrativeArea?: string;
      locality?: string;
      postalCode?: string;
      route?: string;
    }

    class Symbol {
      constructor(opts?: SymbolOptions);
    }

    interface SymbolOptions {
      path: SymbolPath | string;
      anchor?: Point;
      fillColor?: string;
      fillOpacity?: number;
      rotation?: number;
      scale?: number;
      strokeColor?: string;
      strokeOpacity?: number;
      strokeWeight?: number;
    }
  }
}

// Extend Window interface to include google maps
interface Window {
  google?: typeof google;
  initMap?: () => void;
}
