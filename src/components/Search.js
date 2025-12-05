import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Search as SearchIcon, XCircle } from 'lucide-react';
import { useSearchWorker } from '../hooks/useSearchWorker';
import { useRecentSearches } from '../hooks/useRecentSearches';
import { useKeyboardNavigation } from '../hooks/useKeyboardNavigation';
import { TIMEOUTS } from '../utils/constants';

export default function Search({ onSelectLocation, onPreviewLocation, onCancelPreview }) {
    const [searchQuery, setSearchQuery] = useState('');
    const [isExiting, setIsExiting] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const inputRef = useRef(null);
    const hoverTimeoutRef = useRef(null);
    const searchTimeoutRef = useRef(null);

    // Use custom hooks
    const { results, search, clearResults } = useSearchWorker();
    const { recentSearches, saveSearch, deleteAllRecentSearches } = useRecentSearches();

    const handleHoverResult = useCallback((result) => {
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
        }

        hoverTimeoutRef.current = setTimeout(() => {
            if (onPreviewLocation) {
                onPreviewLocation({
                    lat: result.coordinates[1],
                    lng: result.coordinates[0],
                    name: result.name
                });
            }
        }, TIMEOUTS.HOVER_DELAY);
    }, [onPreviewLocation]);

    const handleCancelSearch = useCallback(() => {
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
        }
        setIsExiting(true);
        setTimeout(() => {
            clearResults();
            setIsExiting(false);
            setIsFocused(false);
            if (inputRef.current) {
                inputRef.current.blur();
            }
            if (onCancelPreview) {
                onCancelPreview();
            }
        }, TIMEOUTS.ANIMATION_EXIT);
    }, [clearResults, onCancelPreview]);

    const handleSelectResult = useCallback(async (result) => {
        await saveSearch(result);

        if (onSelectLocation) {
            onSelectLocation({
                lat: result.coordinates[1],
                lng: result.coordinates[0],
                name: result.name
            }, true);
        }
        
        setIsExiting(true);
        setTimeout(() => {
            clearResults();
            setSearchQuery('');
            setIsExiting(false);
            setIsFocused(false);
            if (inputRef.current) {
                inputRef.current.value = '';
                inputRef.current.blur();
            }
        }, TIMEOUTS.ANIMATION_EXIT);
    }, [saveSearch, onSelectLocation, clearResults]);

    const { selectedIndex, handleKeyDown, resetSelection } = useKeyboardNavigation(
        results,
        handleSelectResult,
        handleHoverResult,
        handleCancelSearch
    );

    const handleSearch = (e) => {
        const value = e.target.value;
        setSearchQuery(value);
        resetSelection();

        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = setTimeout(() => {
            search(value);
        }, TIMEOUTS.SEARCH_DEBOUNCE);
    };

    const handleFocus = () => {
        setIsFocused(true);
    };

    const handleBlur = (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
            setTimeout(() => {
                setIsFocused(false);
            }, TIMEOUTS.BLUR_DELAY);
        }
    };

    useEffect(() => {
        return () => {
            if (hoverTimeoutRef.current) {
                clearTimeout(hoverTimeoutRef.current);
            }
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, []);

    return (
        <div className="absolute top-4 left-16 z-[1000] w-80 flex flex-col gap-2">
            <style>{`
                @keyframes slideInUp {
                    from {
                        opacity: 0;
                        transform: translateY(-10px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                @keyframes slideOutDown {
                    from {
                        opacity: 1;
                        transform: translateY(0);
                    }
                    to {
                        opacity: 0;
                        transform: translateY(-10px);
                    }
                }
                @keyframes fadeIn {
                    from {
                        opacity: 0;
                    }
                    to {
                        opacity: 1;
                    }
                }
                @keyframes fadeOut {
                    from {
                        opacity: 1;
                    }
                    to {
                        opacity: 0;
                    }
                }
                .results-container {
                    animation: ${isExiting ? 'slideOutDown' : 'slideInUp'} 0.3s ease-out;
                }
                .results-overlay {
                    animation: ${isExiting ? 'fadeOut' : 'fadeIn'} 0.3s ease-out;
                }
                .result-item {
                    animation: slideInUp 0.3s ease-out;
                }
                .scrollbar-style {
                    scrollbar-width: thin;
                    scrollbar-color: #e5e7eb transparent;
                }
                .scrollbar-style::-webkit-scrollbar {
                    width: 8px;
                }
                .scrollbar-style::-webkit-scrollbar-track {
                    background: transparent;
                }
                .scrollbar-style::-webkit-scrollbar-thumb {
                    background: transparent;
                    border-radius: 4px;
                }
                .scrollbar-style::-webkit-scrollbar-thumb:hover {
                    background: transparent;
                }
            `}</style>
            <div className="flex items-center gap-0.5" onBlur={handleBlur}>
                <>
                    <div className="relative w-full z-[1003]">
                        <input
                            ref={inputRef}
                            type="text"
                            placeholder="Rechercher une adresse"
                            className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-3xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            onKeyDown={handleKeyDown}
                            onChange={handleSearch}
                            onFocus={handleFocus}
                            value={searchQuery}
                        />
                        {searchQuery && (
                            <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 cursor-pointer" onClick={() => {
                                setSearchQuery('');
                                clearResults();
                                resetSelection();
                            }}>
                                <XCircle size={20} />
                            </span>
                        )}
                    </div>
                </>

                <button className="text-gray-500"
                    onClick={handleSearch}
                >
                    <div className="transition-all scale-100 hover:scale-105 px-2 py-2 border border-gray-300 rounded-3xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white flex items-center justify-center h-10">
                        <SearchIcon size={20} />
                    </div>
                </button>
            </div>

            {(results.length > 0 || (isFocused && recentSearches.length > 0 && !searchQuery)) && (
                <>
                    <div
                        className="results-overlay fixed top-0 left-0 w-full h-full bg-transparent z-[1001] cursor-pointer"
                        onClick={handleCancelSearch}
                    ></div>
                    <div className="results-container w-full z-[1002] px-0 py-0 border border-gray-300 rounded-3xl bg-white">
                        <ul className="flex flex-col gap-2 list-none p-2 m-2 scrollbar-style overflow-y-auto h-[500px] max-h-[80vh]">
                            <li></li>
                            {results.length > 0 ? (
                                results.map((result, index) => (
                                    <li
                                        key={result.id}
                                        className={`result-item text-gray-500 hover:text-gray-400 transition-all duration-150 cursor-pointer`}
                                        onClick={() => handleSelectResult(result)}
                                        onMouseEnter={() => handleHoverResult(result)}
                                        onMouseLeave={() => {
                                            if (hoverTimeoutRef.current) {
                                                clearTimeout(hoverTimeoutRef.current);
                                            }
                                        }}
                                    >
                                        <div className={`flex flex-col gap-1 text-gray-500 transition-all duration-150 cursor-pointer rounded-3xl px-6 py-1 ${selectedIndex === index ? 'bg-gray-100 text-gray-400' : 'hover:bg-gray-100 hover:text-gray-400'}`}>
                                            <p className="font-semibold">{result.name}</p>
                                            <p className="text-sm">{result.address}</p>
                                        </div>
                                    </li>
                                ))
                            ) : (
                                <>
                                    <li className="px-6 py-2 text-sm text-gray-400 font-semibold">Recherches récentes</li>
                                    {recentSearches.map((search, index) => (
                                        <li
                                            key={search.id}
                                            className={`result-item text-gray-500 hover:text-gray-400 transition-all duration-150 cursor-pointer`}
                                            onClick={() => handleSelectResult({
                                                id: search.id,
                                                name: search.name,
                                                address: search.address,
                                                type: search.type,
                                                coordinates: [search.lng, search.lat]
                                            })}
                                            onMouseEnter={() => handleHoverResult({
                                                id: search.id,
                                                name: search.name,
                                                address: search.address,
                                                type: search.type,
                                                coordinates: [search.lng, search.lat]
                                            })}
                                            onMouseLeave={() => {
                                                if (hoverTimeoutRef.current) {
                                                    clearTimeout(hoverTimeoutRef.current);
                                                }
                                            }}
                                        >
                                            <div className={`flex flex-col gap-1 text-gray-500 transition-all duration-150 cursor-pointer rounded-3xl px-6 py-1 ${selectedIndex === index ? 'bg-gray-200' : 'hover:bg-gray-200'}`}>
                                                <p className="font-semibold">{search.name}</p>
                                                <p className="text-sm">{search.address}</p>
                                            </div>
                                        </li>
                                    ))}
                                    <li>
                                        <button
                                            className="w-full text-gray-500 bg-gray-100 hover:bg-gray-200 transition-all duration-150 cursor-pointer rounded-3xl px-6 py-1"
                                            onClick={deleteAllRecentSearches}
                                        >
                                            Supprimer les recherches récentes
                                        </button>
                                    </li>
                                </>
                            )}
                            <li></li>
                        </ul>
                    </div>
                </>
            )}
        </div>
    )
}