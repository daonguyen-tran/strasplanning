import { useState, useCallback } from 'react';

export function useKeyboardNavigation(results, onSelect, onHover, onCancel) {
    const [selectedIndex, setSelectedIndex] = useState(-1);

    const handleKeyDown = useCallback((e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => {
                const newIndex = prev < results.length - 1 ? prev + 1 : prev;
                if (results[newIndex] && onHover) {
                    onHover(results[newIndex]);
                }
                return newIndex;
            });
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => {
                const newIndex = prev > 0 ? prev - 1 : prev;
                if (results[newIndex] && onHover) {
                    onHover(results[newIndex]);
                }
                return newIndex;
            });
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (selectedIndex >= 0 && results[selectedIndex]) {
                onSelect(results[selectedIndex]);
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            if (onCancel) {
                onCancel();
            }
        }
    }, [results, selectedIndex, onSelect, onHover, onCancel]);

    const resetSelection = useCallback(() => {
        setSelectedIndex(-1);
    }, []);

    return { selectedIndex, handleKeyDown, resetSelection };
}
