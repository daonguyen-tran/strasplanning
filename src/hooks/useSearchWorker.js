import { useState, useRef, useEffect, useCallback } from 'react';

export function useSearchWorker() {
    const [results, setResults] = useState([]);
    const workerRef = useRef(null);

    useEffect(() => {
        // Initialize web worker
        workerRef.current = new Worker('/search.worker.js');
        
        workerRef.current.onmessage = (event) => {
            if (event.data.type === 'results') {
                setResults(event.data.data);
            }
        };

        return () => {
            if (workerRef.current) {
                workerRef.current.terminate();
            }
        };
    }, []);

    const search = useCallback((query) => {
        if (workerRef.current && query.trim()) {
            workerRef.current.postMessage({ type: 'search', query });
        } else {
            setResults([]);
        }
    }, []);

    const clearResults = useCallback(() => {
        setResults([]);
    }, []);

    return { results, search, clearResults };
}
