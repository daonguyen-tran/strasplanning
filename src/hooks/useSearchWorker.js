import { useState, useRef, useEffect, useCallback } from 'react';

export function useSearchWorker() {
    const [results, setResults] = useState([]);
    const [isReady, setIsReady] = useState(false);
    const workerRef = useRef(null);

    useEffect(() => {
        // Initialize web worker
        workerRef.current = new Worker('/search.worker.js');
        
        workerRef.current.onmessage = (event) => {
            console.log('Worker message received:', event.data);
            if (event.data.type === 'RESULTS') {
                setResults(event.data.results || []);
            } else if (event.data.type === 'READY') {
                console.log('Search worker is ready');
                setIsReady(true);
            }
        };

        workerRef.current.onerror = (error) => {
            console.error('Worker error:', error);
        };

        // Load places data and initialize worker
        const initWorker = async () => {
            try {
                // Try different URLs for Electron compatibility
                let places = [];
                const urls = [
                    '/data/places.json',
                    './data/places.json',
                    `${window.location.origin}/data/places.json`
                ];
                
                for (const url of urls) {
                    try {
                        console.log('Trying to fetch places from:', url);
                        const response = await fetch(url);
                        if (response.ok) {
                            const data = await response.json();
                            // Handle GeoJSON format - extract features
                            if (data.type === 'FeatureCollection' && data.features) {
                                places = data.features.map((feature, index) => ({
                                    id: index,
                                    name: feature.properties?.name || '',
                                    address: feature.properties?.address || '',
                                    type: feature.properties?.type || 'adresse',
                                    coordinates: feature.geometry?.coordinates || [0, 0]
                                }));
                            } else if (Array.isArray(data)) {
                                places = data;
                            }
                            console.log(`Loaded ${places.length} places from ${url}`);
                            break;
                        }
                    } catch (e) {
                        console.log(`Failed to fetch from ${url}:`, e.message);
                    }
                }

                if (places.length > 0) {
                    workerRef.current.postMessage({ type: 'INIT', data: { places } });
                } else {
                    console.error('Could not load places data from any source');
                }
            } catch (error) {
                console.error('Error loading places data:', error);
            }
        };

        initWorker();

        return () => {
            if (workerRef.current) {
                workerRef.current.terminate();
            }
        };
    }, []);

    const search = useCallback((query) => {
        console.log('Search called with query:', query, 'isReady:', isReady);
        if (workerRef.current && query.trim() && isReady) {
            workerRef.current.postMessage({ type: 'SEARCH', data: { query } });
        } else {
            setResults([]);
        }
    }, [isReady]);

    const clearResults = useCallback(() => {
        setResults([]);
    }, []);

    return { results, search, clearResults };
}
