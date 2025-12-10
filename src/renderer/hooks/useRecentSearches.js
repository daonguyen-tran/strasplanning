import { useState, useEffect, useCallback } from 'react';

export function useRecentSearches() {
    const [recentSearches, setRecentSearches] = useState([]);

    useEffect(() => {
        loadRecentSearches();
    }, []);

    const loadRecentSearches = async () => {
        try {
            if (window.electronAPI) {
                const result = await window.electronAPI.getRecentSearches();
                if (result.success && result.data) {
                    setRecentSearches(result.data);
                }
            }
        } catch (error) {
            console.error('Error loading recent searches:', error);
        }
    };

    const saveSearch = useCallback(async (result) => {
        try {
            if (window.electronAPI) {
                await window.electronAPI.saveSearch({
                    name: result.name,
                    address: result.address,
                    lat: result.coordinates[1],
                    lng: result.coordinates[0],
                    type: result.type || 'address'
                });
                await loadRecentSearches();
            }
        } catch (error) {
            console.error('Error saving search:', error);
        }
    }, []);

    const deleteAllRecentSearches = useCallback(async () => {
        try {
            if (window.electronAPI) {
                await window.electronAPI.deleteAllRecentSearches();
                setRecentSearches([]);
            }
        } catch (error) {
            console.error('Error deleting recent searches:', error);
        }
    }, []);

    return { recentSearches, saveSearch, deleteAllRecentSearches };
}
