import { useState, useRef, useCallback } from "react";

/**
 * Hook pour gérer l'état de la carte et des locations
 */
export function useMapState() {
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [previewLocation, setPreviewLocation] = useState(null);
  const [mapRefreshTrigger, setMapRefreshTrigger] = useState(0);
  const restoreViewRef = useRef(null);
  const exportPDFRef = useRef(null);

  const handleSelectLocation = useCallback((location, isPermanent = false) => {
    setSelectedLocation({ ...location, permanent: isPermanent });
    setPreviewLocation(null);
  }, []);

  const handlePreviewLocation = useCallback((location) => {
    setPreviewLocation(location);
  }, []);

  const handleCancelPreview = useCallback(() => {
    setPreviewLocation(null);
    if (restoreViewRef.current) {
      restoreViewRef.current();
    }
  }, []);

  const triggerMapRefresh = useCallback(() => {
    setMapRefreshTrigger(prev => prev + 1);
  }, []);

  return {
    selectedLocation,
    previewLocation,
    mapRefreshTrigger,
    restoreViewRef,
    exportPDFRef,
    handleSelectLocation,
    handlePreviewLocation,
    handleCancelPreview,
    triggerMapRefresh,
  };
}
