# Fiche de Tests - userPreferencesHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/userPreferencesHandlers.js`
- **Fichier de test** : `tests/userPreferencesHandlers.test.js`
- **Nombre de tests** : 12

## Description du Module

Le handler `userPreferencesHandlers` gère les préférences spécifiques à chaque utilisateur, notamment le type de tuile de carte (`mapTileType`). Utilise `userId: 1` par défaut.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `userPreferences:get` | handle | Récupère les préférences utilisateur (userId: 1 par défaut) |
| `userPreferences:update` | handle | Met à jour les préférences utilisateur via upsert |

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('electron', () => ({
  ipcMain: {
    handle: jest.fn(),
    on: jest.fn(),
  },
}));

jest.mock('../src/main/services/database', () => ({
  getPrismaClient: jest.fn(),
}));
```

- **getPrismaClient** : Mock du service database (pas @prisma/client direct)
- **ipcMain** : Mock d'Electron

### Setup

```javascript
const { setupUserPreferencesHandlers } = require('../src/main/handlers/userPreferencesHandlers');
const { getPrismaClient } = require('../src/main/services/database');
```

### Structure des Tests

```
userPreferencesHandlers (12 tests)
├── Handler Registration (3 tests)
├── userPreferences:get (4 tests)
└── userPreferences:update (5 tests)
```

## Cas de Tests Détaillés

### 1. Handler Registration (3 tests)

#### Test 1.1 : Enregistrement handler get
- **Assertion** : `ipcMain.handle` appelé avec `'userPreferences:get'`

#### Test 1.2 : Enregistrement handler update
- **Assertion** : `ipcMain.handle` appelé avec `'userPreferences:update'`

#### Test 1.3 : Confirmation de log
- **Assertion** : `console.log` appelé avec `'✓ User preferences handlers registered'`

### 2. userPreferences:get (4 tests)

#### Test 2.1 : Récupération préférences existantes
- **Données** : Aucun paramètre (userId: 1 par défaut)
- **Mock** : `userPreferences.findUnique()` retourne préférences
- **Données attendues** :
  ```javascript
  {
    id: 1,
    userId: 1,
    mapTileType: 'SATELLITE',
    createdAt: new Date(),
    updatedAt: new Date(),
  }
  ```
- **Retour** : `{ success: true, data: mockPreferences }`
- **Assertions** :
  - `prisma.userPreferences.findUnique` appelé avec `where: { userId: 1 }`
  - Retourne `{ success: true, data: ... }`

#### Test 2.2 : Création préférences par défaut
- **Scénario** : Aucune préférence existante
- **Mock** : 
  - `userPreferences.findUnique()` retourne `null`
  - `userPreferences.create()` retourne nouvelles préférences
- **Valeurs par défaut** :
  ```javascript
  {
    userId: 1,
    mapTileType: 'SATELLITE',
  }
  ```
- **Assertions** :
  - `prisma.userPreferences.create` appelé avec data ci-dessus
  - Retourne `{ success: true, data: ... }`

#### Test 2.3 : Erreur - Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Retour** : `{ success: false, error: 'Database not initialized' }`

#### Test 2.4 : Erreur - Échec de requête
- **Mock** : `userPreferences.findUnique()` rejette avec `Error('DB Error')`
- **Retour** : `{ success: false, error: 'DB Error' }`

### 3. userPreferences:update (5 tests)

#### Test 3.1 : Mise à jour réussie via upsert
- **Données** : `{ mapTileType: 'STANDARD' }`
- **Mock** : `userPreferences.upsert()` retourne préférences mises à jour
- **Assertions** :
  - `prisma.userPreferences.upsert` appelé avec:
    ```javascript
    {
      where: { userId: 1 },
      update: { mapTileType: 'STANDARD' },
      create: { userId: 1, mapTileType: 'STANDARD' },
    }
    ```
  - Retourne `{ success: true, data: updatedPrefs }`

#### Test 3.2 : Création avec valeur par défaut
- **Données** : `{}` (objet vide)
- **Mock** : `userPreferences.upsert()` retourne nouvelles préférences
- **Assertions** :
  - `prisma.userPreferences.upsert` appelé avec:
    ```javascript
    {
      where: { userId: 1 },
      update: { mapTileType: undefined },
      create: { userId: 1, mapTileType: 'SATELLITE' },
    }
    ```

#### Test 3.3 : Gestion type SATELLITE
- **Données** : `{ mapTileType: 'SATELLITE' }`
- **Assertions** :
  - `result.success` est `true`
  - `result.data.mapTileType` est `'SATELLITE'`

#### Test 3.4 : Erreur - Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Retour** : `{ success: false, error: 'Database not initialized' }`

#### Test 3.5 : Erreur - Échec upsert
- **Mock** : `userPreferences.upsert()` rejette avec `Error('Upsert failed')`
- **Retour** : `{ success: false, error: 'Upsert failed' }`

## Résultats des Tests

- **Total** : 12 tests
- **Réussis** : 12
- **Échoués** : 0
- **Couverture** : 100%

## Dépendances

- Jest
- `../src/main/services/database` (getPrismaClient mocké)
- electron (ipcMain mocké)

## Notes Techniques

### Structure des Préférences

| Champ | Type | Défaut | Description |
|-------|------|--------|-------------|
| id | Int | auto | ID auto-incrémenté |
| userId | Int | 1 | ID utilisateur (unique, fixé à 1) |
| mapTileType | String | 'SATELLITE' | Type de tuile carte (SATELLITE/STANDARD) |
| createdAt | DateTime | auto | Date de création |
| updatedAt | DateTime | auto | Date de mise à jour |

### Pattern Upsert
- `update` utilise `upsert` pour éviter vérification existence
- Crée si n'existe pas, met à jour sinon
- Transaction atomique
- Paramètre `create` utilise valeur par défaut `'SATELLITE'` si non fournie

### Format de Retour Standardisé
```javascript
// Succès
{ success: true, data: { ... } }

// Erreur
{ success: false, error: 'Message d\'erreur' }
```

### Différence avec preferences
- **preferences** : Globales à l'application (non implémenté)
- **userPreferences** : Spécifiques à chaque utilisateur
- Exemple : `mapTileType` définit le style de carte (SATELLITE ou STANDARD)

### userId par Défaut
- Le handler utilise `userId: 1` par défaut
- Pas de paramètre userId à fournir côté client
- Simplifie l'API pour application mono-utilisateur

## Commandes d'Exécution

```bash
# Exécuter tous les tests userPreferences
npm test -- userPreferencesHandlers.test.js

# Exécuter en mode watch
npm test -- --watch userPreferencesHandlers.test.js

# Avec couverture
npm test -- --coverage userPreferencesHandlers.test.js
```
