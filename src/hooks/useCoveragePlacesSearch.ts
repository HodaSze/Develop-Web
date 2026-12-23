import { useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  LatLngPoint,
  YOGYA_LOCATION_BIAS,
  buildGoogleMapsPointUrl,
  notifyQuotaExceededIfApplicable,
} from '../utils/coverageBoundary';

export interface ResolvedGooglePlace {
  label: string;
  address?: string;
  point: LatLngPoint;
  mapsUrl: string;
}

export interface UseCoveragePlacesSearchReturn {
  suggestions: google.maps.places.AutocompleteSuggestion[];
  isLoadingSuggestions: boolean;
  isResolvingPlace: boolean;
  placesReady: boolean;
  resolveSuggestion: (
    suggestion: google.maps.places.AutocompleteSuggestion
  ) => Promise<ResolvedGooglePlace | null>;
  searchPlaceByText: (textQuery: string) => Promise<ResolvedGooglePlace | null>;
  resetSession: () => void;
}

export function useCoveragePlacesSearch(
  inputValue: string,
  enabled: boolean
): UseCoveragePlacesSearchReturn {
  const placesLib = useMapsLibrary('places');

  const sessionTokenRef =
    useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const [suggestions, setSuggestions] = useState<
    google.maps.places.AutocompleteSuggestion[]
  >([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isResolvingPlace, setIsResolvingPlace] = useState(false);

  const trimmed = inputValue.trim();
  const isUrlOrCoord =
    /^https?:\/\//i.test(trimmed) ||
    trimmed.includes('maps.app.goo.gl') ||
    /^\(?\s*-?\d{1,2}\.\d+\s*[,\s]\s*-?\d{1,3}\.\d+\s*\)?$/.test(trimmed);

  useEffect(() => {
    if (!placesLib || !enabled || !trimmed || trimmed.length < 2 || isUrlOrCoord) {
      lastFetchedKeyRef.current = null;
      setSuggestions((prev) => (prev.length > 0 ? [] : prev));
      setIsLoadingSuggestions(false);
      return;
    }

    const requestKey = trimmed.toLowerCase();
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setIsLoadingSuggestions(true);

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        sessionToken: sessionTokenRef.current,
        language: 'id',
        region: 'id',
        includedRegionCodes: ['id'],
        locationBias: YOGYA_LOCATION_BIAS,
      })
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions((res.suggestions ?? []).slice(0, 5));
          setIsLoadingSuggestions(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          notifyQuotaExceededIfApplicable(err);
          setSuggestions([]);
          setIsLoadingSuggestions(false);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setIsLoadingSuggestions(false);
      }
    };
  }, [placesLib, enabled, trimmed, isUrlOrCoord]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setSuggestions([]);
    setIsLoadingSuggestions(false);
  }, []);

  const resolveSuggestion = useCallback(
    async (
      suggestion: google.maps.places.AutocompleteSuggestion
    ): Promise<ResolvedGooglePlace | null> => {
      if (!placesLib || !suggestion.placePrediction) return null;

      const pred = suggestion.placePrediction;
      const fallbackLabel = pred.mainText?.text || pred.text.text;
      const place = pred.toPlace();

      setIsResolvingPlace(true);
      try {
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location', 'googleMapsURI'],
        });

        resetSession();

        if (!place.location) return null;

        const point: LatLngPoint = {
          lat: place.location.lat(),
          lng: place.location.lng(),
        };

        return {
          label: place.displayName || fallbackLabel,
          address: place.formattedAddress ?? undefined,
          point,
          mapsUrl: place.googleMapsURI || buildGoogleMapsPointUrl(point),
        };
      } catch (err: unknown) {
        notifyQuotaExceededIfApplicable(err);
        return null;
      } finally {
        setIsResolvingPlace(false);
      }
    },
    [placesLib, resetSession]
  );

  const searchPlaceByText = useCallback(
    async (textQuery: string): Promise<ResolvedGooglePlace | null> => {
      const cleaned = textQuery.trim();
      if (!placesLib || !cleaned) return null;

      setIsResolvingPlace(true);
      try {
        const queryWithRegion = /jogja|yogyakarta|sleman|bantul/i.test(cleaned)
          ? cleaned
          : `${cleaned}, Yogyakarta`;

        const { places } = await placesLib.Place.searchByText({
          textQuery: queryWithRegion,
          fields: ['displayName', 'formattedAddress', 'location', 'googleMapsURI'],
          language: 'id',
          region: 'id',
          locationBias: YOGYA_LOCATION_BIAS,
          maxResultCount: 1,
        });

        const firstPlace = places?.[0];
        if (!firstPlace?.location) return null;

        const point: LatLngPoint = {
          lat: firstPlace.location.lat(),
          lng: firstPlace.location.lng(),
        };

        return {
          label: firstPlace.displayName || cleaned,
          address: firstPlace.formattedAddress ?? undefined,
          point,
          mapsUrl: firstPlace.googleMapsURI || buildGoogleMapsPointUrl(point),
        };
      } catch (err: unknown) {
        notifyQuotaExceededIfApplicable(err);
        return null;
      } finally {
        setIsResolvingPlace(false);
      }
    },
    [placesLib]
  );

  return {
    suggestions,
    isLoadingSuggestions,
    isResolvingPlace,
    placesReady: Boolean(placesLib),
    resolveSuggestion,
    searchPlaceByText,
    resetSession,
  };
}
