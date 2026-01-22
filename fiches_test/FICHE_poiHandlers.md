# Fiche de Tests - poiHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/poiHandlers.js`
- **Fichier de test** : `tests/poiHandlers.test.js`
- **Nombre de tests** : 18

## Description du Module

Le handler `poiHandlers` gère les Points d'Intérêt (POI) sur la carte. Il permet de créer, lire, mettre à jour et supprimer des POIs, ainsi que d'importer des POIs depuis mobile et de supprimer par source.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `poi:getAll` | handle | Liste tous les POIs |
| `poi:create` | handle | Crée un POI |
| `poi:importMultiple` | handle | Importe plusieurs POIs (mobile) |
| `poi:update` | handle | Met à jour un POI |
| `poi:delete` | handle | Supprime un POI |
| `poi:deleteBySource` | handle | Supprime les POIs par source |

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('@prisma/client')
jest.mock('electron')
```

- **PrismaClient** : Mock de la base de données

### Structure des Tests

```
poiHandlers (18 tests)
├── Handler Registration (1 test)
├── poi:getAll (3 tests)
├── poi:create (3 tests)
├── poi:importMultiple (4 tests)
├── poi:update (2 tests)
├── poi:delete (2 tests)
└── poi:deleteBySource (3 tests)
```

## Cas de Tests Détaillés

### 1. poi:getAll (3 tests)

#### Test 1.1 : Liste tous les POIs
- **Mock** : `pointOfInterest.findMany()` retourne POIs avec equipmentDetails/photos JSON
- **Transformation** : Parse JSON, retourne coordonnées restructurées
- **Assertions** :
  - `success: true` avec `data` tableau
  - `equipmentDetails` et `photos` parsés
  - `coordinates: { latitude, longitude }` restructuré
  - Tri par `order: 'asc'`

#### Test 1.2 : Gestion des valeurs null
- **Mock** : POI avec `equipmentDetails: null` et `photos: null`
- **Assertions** :
  - `equipmentDetails` = undefined
  - `photos` = tableau vide `[]`

#### Test 1.3 : Gestion d'erreur
- **Mock** : `pointOfInterest.findMany()` lance une erreur
- **Résultat attendu** : `{ success: false, error: 'message' }`

### 2. poi:create (3 tests)

#### Test 2.1 : Création réussie
- **Données** :
  ```javascript
  {
    id: 'poi_123',
    coordinates: { latitude: 48.8566, longitude: 2.3522 },
    comment: 'New POI',
    equipmentType: 'BARRIER',
    equipmentDetails: { quantity: 5 },
    photos: ['photo1.jpg'],
    order: 1,
    timestamp: 1704110400000
  }
  ```
- **Transformation** : equipmentDetails/photos stringifiés en JSON
- **Assertions** :
  - `prisma.pointOfInterest.create` appelé
  - `success: true` avec `data` retourné
  - `sourceDevice: 'desktop'` par défaut

#### Test 2.2 : Génération d'ID si non fourni
- **Données** : Sans `id`
- **Assertions** : ID généré automatiquement

#### Test 2.3 : Gestion d'erreur
- **Mock** : `pointOfInterest.create()` lance une erreur
- **Résultat attendu** : `{ success: false, error: 'message' }`

### 3. poi:update (2 tests)

#### Test 3.1 : Mise à jour réussie
- **Paramètres** : `(event, 'poi_1', { comment, coordinates, equipmentType, equipmentDetails, photos, order })`
- **Assertions** :
  - `prisma.pointOfInterest.update` appelé avec `where: { id: 'poi_1' }`
  - `success: true` avec `data` mis à jour
  - Coordonnées extraites en `latitude`/`longitude`

#### Test 3.2 : Gestion d'erreur
- **Mock** : `pointOfInterest.update()` lance une erreur
- **Résultat attendu** : `{ success: false, error: 'message' }`

### 4. poi:delete (2 tests)

#### Test 4.1 : Suppression réussie
- **Paramètres** : `(event, 'poi_1')`
- **Assertions** :
  - `prisma.pointOfInterest.delete` appelé avec `where: { id: 'poi_1' }`
  - Retourne `{ success: true, message: 'POI deleted' }`

#### Test 4.2 : Gestion d'erreur
- **Mock** : `pointOfInterest.delete()` lance une erreur
- **Résultat attendu** : `{ success: false, error: 'message' }`

### 5. poi:importMultiple (4 tests)

#### Test 5.1 : Import réussi
- **Données** :
  ```javascript
  [
    { id: 'poi_1', coordinates: { latitude: 48.8566, longitude: 2.3522 }, comment: 'POI 1', equipmentType: 'BARRIER', equipmentDetails: { quantity: 5 }, photos: [], order: 0, timestamp: Date.now() },
    { id: 'poi_2', coordinates: { latitude: 48.8567, longitude: 2.3523 }, comment: 'POI 2', equipmentType: 'FENCE', equipmentDetails: { quantity: 10 }, photos: [], order: 1, timestamp: Date.now() }
  ]
  ```
- **Actions** :
  1. Stringifier equipmentDetails/photos pour chaque POI
  2. Définir `sourceDevice = 'mobile'`
  3. `create` appelé pour chaque POI
- **Assertions** :
  - `prisma.pointOfInterest.create` appelé 2 fois
  - Retourne `{ success: true, message: 'Imported 2 POIs', data: [...] }`

#### Test 5.2 : Validation - entrée null
- **Données** : `null`
- **Résultat attendu** : `{ success: false, error: 'No POIs to import' }`

#### Test 5.3 : Validation - array vide
- **Données** : `[]`
- **Résultat attendu** : `{ success: false, error: 'No POIs to import' }`

#### Test 5.4 : Gestion d'erreur
- **Mock** : `pointOfInterest.create()` lance une erreur
- **Résultat attendu** : `{ success: false, error: 'message' }`

### 6. poi:deleteBySource (3 tests)

#### Test 6.1 : Suppression par source réussie
- **Paramètres** : `(event, 'mobile')`
- **Assertions** :
  - `prisma.pointOfInterest.deleteMany` appelé avec `where: { sourceDevice: 'mobile' }`
  - Retourne `{ success: true, message: 'Deleted 5 POIs from source: mobile', count: 5 }`

#### Test 6.2 : Aucun POI à supprimer
- **Mock** : `deleteMany` retourne `{ count: 0 }`
- **Assertions** : `success: true` avec `count: 0`

#### Test 6.3 : Gestion d'erreur
- **Mock** : `pointOfInterest.deleteMany()` lance une erreur
- **Résultat attendu** : `{ success: false, error: 'message' }`

## Résultats des Tests

- **Total** : 18 tests
- **Réussis** : 18
- **Échoués** : 0
- **Couverture** : 100%

## Dépendances

- Jest
- @prisma/client (mocké)
- electron (ipcMain mocké)

## Notes Techniques

### Structure des Données

#### POI (Prisma: pointOfInterest)
- `id` : Identifiant unique (string, généré si non fourni)
- `latitude` : Coordonnée GPS
- `longitude` : Coordonnée GPS
- `comment` : Commentaire (string)
- `equipmentType` : Type d'équipement ('BARRIER', 'FENCE', etc.)
- `equipmentDetails` : JSON stringifié (objet)
- `photos` : JSON stringifié (array de strings)
- `timestamp` : Date/timestamp
- `order` : Ordre d'affichage (number)
- `sourceDevice` : 'mobile' ou 'desktop' (défaut: 'desktop')
- `completed` : Statut de complétion (défaut: false)

### Format d'entrée API
- Coordonnées passées en objet : `coordinates: { latitude, longitude }`
- Transformées en champs plats pour Prisma

### JSON Fields
- `equipmentDetails` et `photos` : Stockés en String JSON dans la base
- Parsés automatiquement à la lecture
- Stringifiés automatiquement à l'écriture
- Valeurs null gérées : `equipmentDetails` → undefined, `photos` → []

### Sources (sourceDevice)
- **desktop** : POI créés depuis l'application desktop
- **mobile** : POI importés depuis application mobile
- Suppression sélective via `poi:deleteBySource`

### Import Mobile (poi:importMultiple)
- Insert individuel avec `create` pour chaque POI
- `sourceDevice` forcé à 'mobile'
- Retourne le nombre de POIs importés

## Commandes d'Exécution

```bash
# Exécuter tous les tests POI
npm test -- poiHandlers.test.js

# Exécuter en mode watch
npm test -- --watch poiHandlers.test.js

# Avec couverture
npm test -- --coverage poiHandlers.test.js
```
