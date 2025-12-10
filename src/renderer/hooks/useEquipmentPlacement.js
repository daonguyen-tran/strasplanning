import { useState, useCallback } from 'react';
import api from '../services/api';

/**
 * Custom hook for managing equipment placement on map points
 * Provides methods to create points, add/remove equipment, and manage state
 */
export function useEquipmentPlacement() {
    const [mapPoints, setMapPoints] = useState([]);
    const [equipments, setEquipments] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Load all equipments
    const loadEquipments = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await api.equipment.getAll();
            if (result.success) {
                setEquipments(result.data);
            } else {
                setError(result.error);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Load all map points with equipment
    const loadMapPoints = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await api.mapPoint.getAll();
            if (result.success) {
                setMapPoints(result.data);
            } else {
                setError(result.error);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    // Create a new map point
    const createMapPoint = useCallback(async (lat, lng, description = null) => {
        setLoading(true);
        setError(null);
        try {
            const result = await api.mapPoint.create({ lat, lng, description });
            if (result.success) {
                setMapPoints(prev => [...prev, result.data]);
                return result.data;
            } else {
                setError(result.error);
                return null;
            }
        } catch (err) {
            setError(err.message);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    // Add equipment to a point
    const addEquipmentToPoint = useCallback(async (pointId, equipmentId, lengthOptionId = null, quantity = 1) => {
        setLoading(true);
        setError(null);
        try {
            const result = await api.mapPoint.addEquipment({
                pointId,
                equipmentId,
                lengthOptionId,
                quantity
            });
            if (result.success) {
                // Refresh the specific point
                const pointResult = await api.mapPoint.getById(pointId);
                if (pointResult.success) {
                    setMapPoints(prev => prev.map(p => p.id === pointId ? pointResult.data : p));
                }
                return result.data;
            } else {
                setError(result.error);
                return null;
            }
        } catch (err) {
            setError(err.message);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    // Update equipment on a point
    const updatePointEquipment = useCallback(async (pointEquipmentId, lengthOptionId = null, quantity = null) => {
        setLoading(true);
        setError(null);
        try {
            const updateData = { id: pointEquipmentId };
            if (lengthOptionId !== null) updateData.lengthOptionId = lengthOptionId;
            if (quantity !== null) updateData.quantity = quantity;

            const result = await api.mapPoint.updateEquipment(updateData);
            if (result.success) {
                // Refresh all points to get the updated data
                await loadMapPoints();
                return result.data;
            } else {
                setError(result.error);
                return null;
            }
        } catch (err) {
            setError(err.message);
            return null;
        } finally {
            setLoading(false);
        }
    }, [loadMapPoints]);

    // Remove equipment from a point
    const removeEquipmentFromPoint = useCallback(async (pointEquipmentId) => {
        setLoading(true);
        setError(null);
        try {
            const result = await api.mapPoint.removeEquipment(pointEquipmentId);
            if (result.success) {
                // Refresh all points
                await loadMapPoints();
                return true;
            } else {
                setError(result.error);
                return false;
            }
        } catch (err) {
            setError(err.message);
            return false;
        } finally {
            setLoading(false);
        }
    }, [loadMapPoints]);

    // Delete a map point
    const deleteMapPoint = useCallback(async (pointId) => {
        setLoading(true);
        setError(null);
        try {
            const result = await api.mapPoint.delete(pointId);
            if (result.success) {
                setMapPoints(prev => prev.filter(p => p.id !== pointId));
                return true;
            } else {
                setError(result.error);
                return false;
            }
        } catch (err) {
            setError(err.message);
            return false;
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        mapPoints,
        equipments,
        loading,
        error,
        loadEquipments,
        loadMapPoints,
        createMapPoint,
        addEquipmentToPoint,
        updatePointEquipment,
        removeEquipmentFromPoint,
        deleteMapPoint
    };
}
