# Fiche de Tests - syncHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/syncHandlers.js`
- **Fichier de test** : `tests/syncHandlers.test.js`
- **Nombre de tests** : 10

## Description du Module

Le handler `syncHandlers` gère la synchronisation de données entre l'application desktop et mobile, ainsi que l'import/export de données JSON.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `sync:getConnectionInfo` | handle | Récupère les infos de connexion réseau |
| `sync:readSample` | handle | Lit un fichier échantillon JSON |
| `sync:importSample` | handle | Importe des données depuis JSON |

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('electron')
jest.mock('../src/main/services/database')
jest.mock('../src/main/services/syncService')
jest.mock('../src/main/utils/network')
```

- **database service** : Mock de `getPrismaClient`
- **syncService** : Mock de `readSampleJson`, `importSampleData`
- **network utils** : Mock de `getLocalIpAddress`

### Structure des Tests

```
syncHandlers (10 tests)
├── Handler Registration (3 tests)
├── sync:getConnectionInfo (2 tests)
├── sync:readSample (2 tests)
└── sync:importSample (3 tests)
```

## Cas de Tests Détaillés

### 1. sync:getConnectionInfo (2 tests)

#### Test 1.1 : Récupération infos connexion réussie
- **Mock** : `getLocalIpAddress()` retourne '192.168.1.100'
- **Données attendues** :
  ```javascript
  {
    success: true,
    data: {
      ip: '192.168.1.100',
      port: 5555,
      projectName: 'Nidhoggr Event',
      projectId: 'default-project'
    }
  }
  ```
- **Assertions** :
  - `getLocalIpAddress` appelé
  - Retourne infos de connexion complètes

#### Test 1.2 : Gestion d'erreur
- **Mock** : `getLocalIpAddress()` lance une erreur 'Network error'
- **Résultat attendu** : `{ success: false, error: 'Network error' }`

### 2. sync:readSample (2 tests)

#### Test 2.1 : Lecture fichier JSON réussie
- **Mock** : `readSampleJson()` retourne données POIs
- **Données mockées** :
  ```javascript
  {
    pois: [{
      id: 'poi_1',
      coordinates: { latitude: 48.8566, longitude: 2.3522 }
    }]
  }
  ```
- **Assertions** :
  - `readSampleJson` appelé
  - Retourne `{ success: true, data: mockData }`

#### Test 2.2 : Erreur de lecture
- **Mock** : `readSampleJson()` lance erreur 'File not found'
- **Résultat attendu** : `{ success: false, error: 'File not found' }`

### 3. sync:importSample (3 tests)

#### Test 3.1 : Import réussi
- **Mock** : `importSampleData()` résout avec résumé
- **Données résumé** :
  ```javascript
  {
    imported: 10,
    skipped: 2,
    errors: 0
  }
  ```
- **Assertions** :
  - `getPrismaClient` appelé
  - `importSampleData` appelé avec prisma client
  - Retourne `{ success: true, summary: mockSummary }`

#### Test 3.2 : Erreur d'import
- **Mock** : `importSampleData()` rejette avec 'Import error'
- **Résultat attendu** : `{ success: false, error: 'Import error' }`

#### Test 3.3 : Database non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Mock** : `importSampleData()` rejette avec 'Database not initialized'
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

## Résultats des Tests

- **Total** : 10 tests
- **Réussis** : 10
- **Échoués** : 0
- **Couverture** : 100%

## Dépendances

- Jest
- services/database (mocké)
- services/syncService (mocké)
- utils/network (mocké)
- electron (ipcMain mocké)

## Notes Techniques

### Infos de Connexion
- Utilise `getLocalIpAddress()` du module network
- Port configuré : 5555
- Inclut projectName et projectId
- Utilisé pour sync mobile - desktop

### Lecture Fichiers JSON
- Utilise `readSampleJson()` du syncService
- Retourne données structurées (pois avec coordonnées)
- Gestion erreurs via try/catch

### Import de Données
- Utilise `importSampleData(prisma)` du syncService
- Retourne résumé : imported, skipped, errors
- Nécessite connexion base de données active

### Format de Données
```javascript
{
  pois: [{
    id: 'poi_1',
    coordinates: { latitude: 48.8566, longitude: 2.3522 }
  }]
}
```

## Commandes d'Exécution

```bash
# Exécuter tous les tests sync
npm test -- syncHandlers.test.js

# Exécuter en mode watch
npm test -- --watch syncHandlers.test.js

# Avec couverture
npm test -- --coverage syncHandlers.test.js
```
