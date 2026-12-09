/// <reference types="google.maps" />
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import { CheckCircle2, LocateFixed, MapPin, RefreshCw, TriangleAlert } from 'lucide-react';
import { SCHOOL_COORDS } from '../data/initialData';
import { AppSettings, LocationState } from '../types/attendance';

const GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

interface RealtimeMapCardProps {
  location: LocationState;
  settings: AppSettings;
  onRefreshGps: () => void;
}

interface CircleAndPanProps {
  schoolCenter: google.maps.LatLngLiteral;
  userCenter: google.maps.LatLngLiteral;
  radiusMeters: number;
  isWithin: boolean;
  recenterTick: number;
}

const MapViewportAndCircle: React.FC<CircleAndPanProps> = ({
  schoolCenter,
  userCenter,
  radiusMeters,
  isWithin,
  recenterTick,
}) => {
  const map = useMap();
  const circleRef = useRef<google.maps.Circle | null>(null);

  // Store imperative google.maps.Circle in useRef (avoid useState overlay anti-pattern)
  useEffect(() => {
    if (!map || typeof google === 'undefined' || !google.maps?.Circle) return;

    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center: schoolCenter,
        radius: radiusMeters,
        strokeColor: isWithin ? '#16a34a' : '#d97706',
        strokeOpacity: 0.75,
        strokeWeight: 2,
        fillColor: isWithin ? '#22c55e' : '#f59e0b',
        fillOpacity: 0.14,
      });
    } else {
      circleRef.current.setOptions({
        center: schoolCenter,
        radius: radiusMeters,
        strokeColor: isWithin ? '#16a34a' : '#d97706',
        fillColor: isWithin ? '#22c55e' : '#f59e0b',
      });
    }
  }, [map, schoolCenter.lat, schoolCenter.lng, radiusMeters, isWithin]);

  useEffect(() => {
    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!map) return;
    map.panTo(userCenter);
  }, [map, userCenter.lat, userCenter.lng, recenterTick]);

  return null;
};

interface InnerMapViewProps {
  location: LocationState;
  settings: AppSettings;
  recenterTick: number;
}

const InnerGoogleMapView: React.FC<InnerMapViewProps> = ({
  location,
  settings,
  recenterTick,
}) => {
  const status = useApiLoadingStatus();
  const [schoolMarker, setSchoolMarker] =
    useState<google.maps.marker.AdvancedMarkerElement | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);

  const schoolMarkerRef = useCallback(
    (marker: google.maps.marker.AdvancedMarkerElement | null) => {
      setSchoolMarker(marker);
    },
    []
  );

  const schoolLat = settings.schoolLatitude ?? SCHOOL_COORDS.latitude;
  const schoolLng = settings.schoolLongitude ?? SCHOOL_COORDS.longitude;
  const schoolLabel = settings.locationName || location.label || SCHOOL_COORDS.name;
  const schoolPos = { lat: schoolLat, lng: schoolLng };
  const userPos = { lat: location.latitude, lng: location.longitude };

  if (status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-800 px-3 text-center gap-1.5">
        <TriangleAlert className="w-6 h-6 text-amber-500" />
        <p className="text-[11px] font-bold text-[#0f2547] dark:text-slate-100">
          Peta Google Maps gagal dimuat
        </p>
        <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono-tabular">
          {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
        </p>
      </div>
    );
  }

  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      defaultCenter={userPos}
      defaultZoom={16}
      gestureHandling="greedy"
      disableDefaultUI
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      style={{ width: '100%', height: '100%' }}
    >
      <MapViewportAndCircle
        schoolCenter={schoolPos}
        userCenter={userPos}
        radiusMeters={settings.maxRadiusMeters || 250}
        isWithin={location.isWithinSchoolArea}
        recenterTick={recenterTick}
      />

      {/* Titik Target Sekolah */}
      <AdvancedMarker
        ref={schoolMarkerRef}
        position={schoolPos}
        title={schoolLabel}
        onClick={() => setInfoOpen(true)}
      >
        <Pin background="#0d62d6" borderColor="#08388a" glyphColor="#ffffff" scale={0.95} />
      </AdvancedMarker>

      {infoOpen && schoolMarker && (
        <InfoWindow anchor={schoolMarker} onCloseClick={() => setInfoOpen(false)}>
          <div className="text-xs text-slate-800 space-y-0.5 max-w-[180px]">
            <p className="font-bold">{schoolLabel}</p>
            <p className="text-[11px] text-slate-600">
              Radius absensi: {settings.maxRadiusMeters}m
            </p>
          </div>
        </InfoWindow>
      )}

      {/* Posisi GPS User Saat Ini */}
      <AdvancedMarker position={userPos} title="Posisi Anda (Realtime)">
        <div className="relative flex items-center justify-center">
          <span
            className={`absolute w-7 h-7 rounded-full animate-ping opacity-45 ${
              location.isWithinSchoolArea ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
          <span
            className={`relative w-4 h-4 rounded-full border-2 border-white shadow-md ${
              location.isWithinSchoolArea ? 'bg-emerald-600' : 'bg-amber-500'
            }`}
          />
        </div>
      </AdvancedMarker>
    </GoogleMap>
  );
};

export const RealtimeMapCard: React.FC<RealtimeMapCardProps> = ({
  location,
  settings,
  onRefreshGps,
}) => {
  const [recenterTick, setRecenterTick] = useState(0);

  const handleRefresh = () => {
    setRecenterTick((v) => v + 1);
    onRefreshGps();
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl p-3.5 shadow-[0_4px_18px_rgba(15,64,148,0.07)] border border-blue-100/70 dark:border-slate-800 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#eef4ff] dark:bg-slate-800 text-[#0d62d6] dark:text-sky-400 flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-extrabold text-[#0f2547] dark:text-white leading-tight truncate">
              Lokasi Absensi (Realtime)
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
              {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          aria-label="Perbarui posisi GPS realtime"
          className="min-h-[32px] px-2.5 rounded-xl bg-[#eef4ff] dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-slate-700 text-[#0d62d6] dark:text-sky-400 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${location.isLoading ? 'animate-spin' : ''}`} />
          <span>GPS</span>
        </button>
      </div>

      {/* Interactive Google Map Container with Explicit Height */}
      <div className="relative h-44 sm:h-48 w-full rounded-xl overflow-hidden border border-blue-100 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
        {GOOGLE_MAPS_API_KEY ? (
          <APIProvider
            apiKey={GOOGLE_MAPS_API_KEY}
            language="id"
            region="ID"
            libraries={['marker']}
          >
            <InnerGoogleMapView
              location={location}
              settings={settings}
              recenterTick={recenterTick}
            />
          </APIProvider>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center px-3 text-center gap-1.5">
            <LocateFixed className="w-6 h-6 text-[#0d62d6] dark:text-sky-400" />
            <p className="text-xs font-bold text-[#0f2547] dark:text-white">
              {settings.locationName || location.label}
            </p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono-tabular">
              {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
            </p>
          </div>
        )}

        {/* School Name Floating Tag */}
        <div className="pointer-events-none absolute top-2 left-2 z-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs px-2.5 py-1 rounded-lg shadow-sm border border-blue-100 dark:border-slate-700 max-w-[85%]">
          <p className="text-[10px] font-bold text-[#0f2547] dark:text-white truncate">
            {settings.locationName || location.label}
          </p>
        </div>
      </div>

      {/* Status Footer */}
      <div
        className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold flex items-center justify-between gap-2 ${
          location.isWithinSchoolArea
            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800'
            : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800'
        }`}
      >
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {location.isWithinSchoolArea
              ? 'Lokasi sesuai area sekolah'
              : `Di luar radius (${location.distanceMeters}m)`}
          </span>
        </span>
        <span className="font-mono-tabular shrink-0">{location.distanceMeters}m</span>
      </div>
    </div>
  );
};
