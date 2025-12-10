import { useState, useCallback } from 'react';

/**
 * Generic hook to handle async Electron API calls.
 * Manages loading, error, and success states.
 *
 * @param {Function} asyncFn - The async function to execute
 * @returns {Object} { execute, loading, error, data }
 */
export function useElectronApi(asyncFn) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [data, setData] = useState(null);

    const execute = useCallback(
        async (...args) => {
            setLoading(true);
            setError(null);
            try {
                const result = await asyncFn(...args);
                if (result.success) {
                    setData(result.data || result.summary || result);
                    return result;
                } else {
                    const err = result.error || 'Unknown error';
                    setError(err);
                    return result;
                }
            } catch (err) {
                const errorMsg = err.message || String(err);
                setError(errorMsg);
                return { success: false, error: errorMsg };
            } finally {
                setLoading(false);
            }
        },
        [asyncFn]
    );

    return { execute, loading, error, data };
}
