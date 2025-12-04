import React from 'react';
import { useState, useEffect, useRef } from 'react';
import Fuse from 'fuse.js';

export default function Search({ onSelectLocation, onPreviewLocation, onCancelPreview }) {

    const [results, setResults] = useState([]);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const [placesData, setPlacesData] = useState([]);
    const [fuse, setFuse] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [isWorkerReady, setIsWorkerReady] = useState(false);
    const [isExiting, setIsExiting] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const [recentSearches, setRecentSearches] = useState([]);
    const inputRef = useRef(null);
    const hoverTimeoutRef = useRef(null);
    const searchTimeoutRef = useRef(null);
    const workerRef = useRef(null);

    useEffect(() => {
        const loadRecentSearches = async () => {
            if (window.electronAPI && window.electronAPI.getRecentSearches) {
                const response = await window.electronAPI.getRecentSearches();
                if (response.success) {
                    setRecentSearches(response.data);
                }
            }
        };

        loadRecentSearches();

        workerRef.current = new Worker('./search.worker.js');

        workerRef.current.onmessage = (e) => {
            const { type, results } = e.data;

            if (type === 'READY') {
                setIsWorkerReady(true);
            } else if (type === 'RESULTS') {
                setResults(results);
                setSelectedIndex(-1);
            }
        };

        fetch('./data/places.json')
            .then(response => response.json())
            .then(data => {
                const places = data.features.map((feature, index) => ({
                    id: index,
                    name: feature.properties.name,
                    address: feature.properties.address,
                    type: feature.properties.type,
                    coordinates: feature.geometry.coordinates
                }));
                setPlacesData(places);

                if (workerRef.current) {
                    workerRef.current.postMessage({ type: 'INIT', data: { places } });
                }
            })
            .catch(error => console.error('Erreur chargement données:', error));

        return () => {
            if (workerRef.current) {
                workerRef.current.terminate();
            }
        };
    }, []);

    function getResults(query) {
        if (!isWorkerReady || !query || query.trim().length < 2) {
            setResults([]);
            setSelectedIndex(-1);
            return;
        }

        if (workerRef.current) {
            workerRef.current.postMessage({ type: 'SEARCH', data: { query } });
        }
    }

    const handleSelectResult = async (result) => {
        if (window.electronAPI && window.electronAPI.saveSearch) {
            if (!recentSearches.find(search => search.name === result.name && search.address === result.address))
                await window.electronAPI.saveSearch({
                    name: result.name,
                    address: result.address,
                    lat: result.coordinates[1],
                    lng: result.coordinates[0],
                    type: result.type
                });

            const response = await window.electronAPI.getRecentSearches();
            if (response.success) {
                setRecentSearches(response.data);
            }
        }

        if (onSelectLocation) {
            onSelectLocation({
                lat: result.coordinates[1],
                lng: result.coordinates[0],
                name: result.name
            }, true);
        }
        setIsExiting(true);
        setTimeout(() => {
            setResults([]);
            setSelectedIndex(-1);
            setSearchQuery('');
            setIsExiting(false);
            setIsFocused(false);
            if (inputRef.current) {
                inputRef.current.value = '';
                inputRef.current.blur();
            }
        }, 300);
    }

    const handleDeleteRecentSearches = async () => {
        if (window.electronAPI && window.electronAPI.deleteAllRecentSearches) {
            await window.electronAPI.deleteAllRecentSearches();
            const response = await window.electronAPI.getRecentSearches();
            if (response.success) {
                setRecentSearches(response.data);
            } else {
                console.error('Erreur suppression recherches récentes:', response.error);
            }
        } else {
            console.error('Erreur suppression recherches récentes:', 'window.electronAPI.deleteAllRecentSearches not found');
        }
    }

    const handleHoverResult = (result) => {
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
        }, 500);
    }

    const handleCancelSearch = () => {
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
        }
        setIsExiting(true);
        setTimeout(() => {
            setResults([]);
            setSelectedIndex(-1);
            setIsExiting(false);
            setIsFocused(false);
            if (inputRef.current) {
                inputRef.current.blur();
            }
            if (onCancelPreview) {
                onCancelPreview();
            }
        }, 300);
    }

    const handleSearch = (e) => {
        const value = e.target.value;
        setSearchQuery(value);

        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        searchTimeoutRef.current = setTimeout(() => {
            getResults(value);
        }, 150);
    }

    const handleFocus = () => {
        setIsFocused(true);
        if (!searchQuery || searchQuery.trim().length < 2) {
            setRecentSearches(recentSearches);
        }
    };

    const handleBlur = (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
            setTimeout(() => {
                setIsFocused(false);
            }, 200);
        }
    };

    const handleKeyDown = (e) => {
        if (results.length === 0) {
            if (e.key === 'Enter') {
                handleSearch(e);
            }
            return;
        }

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex((prevIndex) => {
                const newIndex = prevIndex < results.length - 1 ? prevIndex + 1 : 0;
                handleHoverResult(results[newIndex]);
                return newIndex;
            });
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex((prevIndex) => {
                const newIndex = prevIndex > 0 ? prevIndex - 1 : results.length - 1;
                handleHoverResult(results[newIndex]);
                return newIndex;
            });
        } else if (e.key === 'Enter') {
            if (selectedIndex >= 0) {
                e.preventDefault();
                handleSelectResult(results[selectedIndex]);
            } else {
                handleSearch(e);
            }
        } else if (e.key === 'Escape') {
            handleCancelSearch();
        }
    }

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
                                setResults([]);
                                setSelectedIndex(-1);
                            }}><ClearSearchBarIcon /></span>
                        )}
                    </div>
                </>

                <button className="text-gray-500"
                    onClick={handleSearch}
                >
                    <svg
                        viewBox="0 0 24 24"
                        className="transition-all scale-100 hover:scale-105 px-2 py-2 border border-gray-300 rounded-3xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white flex items-center justify-center h-10"
                        xmlns="http://www.w3.org/2000/svg"
                    >
                        <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M18.319 14.4326C20.7628 11.2941 20.542 6.75347 17.6569 3.86829C14.5327 0.744098 9.46734 0.744098 6.34315 3.86829C3.21895 6.99249 3.21895 12.0578 6.34315 15.182C9.22833 18.0672 13.769 18.2879 16.9075 15.8442C16.921 15.8595 16.9351 15.8745 16.9497 15.8891L21.1924 20.1317C21.5829 20.5223 22.2161 20.5223 22.6066 20.1317C22.9971 19.7412 22.9971 19.1081 22.6066 18.7175L18.364 14.4749C18.3493 14.4603 18.3343 14.4462 18.319 14.4326ZM16.2426 5.28251C18.5858 7.62565 18.5858 11.4246 16.2426 13.7678C13.8995 16.1109 10.1005 16.1109 7.75736 13.7678C5.41421 11.4246 5.41421 7.62565 7.75736 5.28251C10.1005 2.93936 13.8995 2.93936 16.2426 5.28251Z"
                            fill="currentColor"
                        />
                    </svg>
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
                                            onClick={() => {
                                                handleDeleteRecentSearches();
                                            }}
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

function ClearSearchBarIcon() {
    return (
        <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
        >
            <path
                d="M16.3394 9.32245C16.7434 8.94589 16.7657 8.31312 16.3891 7.90911C16.0126 7.50509 15.3798 7.48283 14.9758 7.85938L12.0497 10.5866L9.32245 7.66048C8.94589 7.25647 8.31312 7.23421 7.90911 7.61076C7.50509 7.98731 7.48283 8.62008 7.85938 9.0241L10.5866 11.9502L7.66048 14.6775C7.25647 15.054 7.23421 15.6868 7.61076 16.0908C7.98731 16.4948 8.62008 16.5171 9.0241 16.1405L11.9502 13.4133L14.6775 16.3394C15.054 16.7434 15.6868 16.7657 16.0908 16.3891C16.4948 16.0126 16.5171 15.3798 16.1405 14.9758L13.4133 12.0497L16.3394 9.32245Z"
                fill="currentColor"
            />
            <path
                fill-rule="evenodd"
                clip-rule="evenodd"
                d="M1 12C1 5.92487 5.92487 1 12 1C18.0751 1 23 5.92487 23 12C23 18.0751 18.0751 23 12 23C5.92487 23 1 18.0751 1 12ZM12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12C21 16.9706 16.9706 21 12 21Z"
                fill="currentColor"
            />
        </svg>
    )
}