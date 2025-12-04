importScripts('https://cdn.jsdelivr.net/npm/fuse.js@7.1.0/dist/fuse.min.js');

let fuse = null;
let allPlaces = [];

self.onmessage = function(e) {
  const { type, data } = e.data;

  if (type === 'INIT') {
    const { places } = data;
    allPlaces = places;
    fuse = new Fuse(places, {
      keys: [
        { name: 'name', weight: 0.5 },
        { name: 'address', weight: 0.4 },
        { name: 'type', weight: 0.1 }
      ],
      threshold: 0.4,
      minMatchCharLength: 2,
      ignoreLocation: true,
      useExtendedSearch: false,
      shouldSort: true,
      findAllMatches: false
    });
    self.postMessage({ type: 'READY' });
  } else if (type === 'SEARCH') {
    const { query } = data;
    
    if (!fuse || !query || query.trim().length < 2) {
      self.postMessage({ type: 'RESULTS', results: [] });
      return;
    }

    // Détecter si la requête contient un numéro au début
    const numberMatch = query.match(/^\s*(\d+)\s*/);
    const hasNumber = numberMatch !== null;
    const queryNumber = hasNumber ? numberMatch[1] : null;

    let searchResults = fuse.search(query);
    let formattedResults = searchResults.map(result => result.item);

    // Si un numéro est détecté, filtrer strictement
    if (hasNumber && queryNumber) {
      formattedResults = formattedResults.filter(result => {
        const addressMatch = result.address.match(/^\s*(\d+)/);
        return addressMatch && addressMatch[1] === queryNumber;
      });
    }

    // Trier: POI (type !== 'adresse') en premier, puis ceux sans numéro, puis avec numéro
    formattedResults.sort((a, b) => {
      const aIsPOI = a.type !== 'adresse';
      const bIsPOI = b.type !== 'adresse';
      
      // POI d'abord
      if (aIsPOI && !bIsPOI) return -1;
      if (!aIsPOI && bIsPOI) return 1;
      
      // Si même type, ceux sans numéro de rue avant
      const aHasNumber = /^\s*\d+/.test(a.name);
      const bHasNumber = /^\s*\d+/.test(b.name);
      
      if (!aHasNumber && bHasNumber) return -1;
      if (aHasNumber && !bHasNumber) return 1;
      
      return 0;
    });

    const limitedResults = formattedResults.slice(0, 25);
    
    self.postMessage({ type: 'RESULTS', results: limitedResults });
  }
};
