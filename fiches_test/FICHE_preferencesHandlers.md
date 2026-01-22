# Fiche de Tests - preferencesHandlers

## Informations Generales

- **Module teste** : `src/main/handlers/preferencesHandlers.js`
- **Fichier de test** : `tests/preferencesHandlers.test.js`
- **Nombre de tests** : 11


## Description du Module

Le handler `preferencesHandlers` gere les preferences utilisateur de l'application. Il permet de recuperer et mettre a jour les parametres de configuration lies a l'utilisateur.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `getUserPreferences` | handle | Recupere les preferences utilisateur (creation si inexistant) |
| `updateUserPreferences` | handle | Met a jour les preferences utilisateur |

## Architecture des Tests

### Mocks Utilises

```javascript
jest.mock('@prisma/client', () => {
  const mockPrismaInstance = {
    userPreferences: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
  return {
    PrismaClient: jest.fn(() => mockPrismaInstance),
  };
});
jest.mock('electron')
```

- **PrismaClient** : Mock de la base de donnees avec modele `userPreferences`

### Structure des Tests

```
preferencesHandlers (11 tests)
 Handler Registration (3 tests)
 getUserPreferences (3 tests)
 updateUserPreferences (5 tests)
```

## Cas de Tests Detailles

### 1. Handler Registration (3 tests)

#### Test 1.1 : Enregistrement du handler getUserPreferences
- **Assertion** : `ipcMain.handle` appele avec `'getUserPreferences'`

#### Test 1.2 : Enregistrement du handler updateUserPreferences
- **Assertion** : `ipcMain.handle` appele avec `'updateUserPreferences'`

#### Test 1.3 : Log de confirmation
- **Assertion** : `console.log` appele avec `' Preferences handlers registered'`

### 2. getUserPreferences (3 tests)

#### Test 2.1 : Recuperation de preferences existantes
- **Mock** : `userPreferences.findFirst()` retourne des preferences
- **Donnees attendues** :
  ```javascript
  {
    id: 1,
    userId: 1,
    mapTileType: 'SATELLITE',
    createdAt: new Date(),
    updatedAt: new Date(),
  }
  ```
- **Assertions** :
  - `prisma.userPreferences.findFirst` appele avec `{ where: { userId: 1 } }`
  - Retourne `{ success: true, data: mockPreferences }`

#### Test 2.2 : Creation de preferences par defaut
- **Scenario** : Aucune preference n'existe
- **Mock** : 
  - `userPreferences.findFirst()` retourne `null`
  - `userPreferences.create()` retourne nouvelles preferences
- **Valeurs par defaut** :
  - `userId`: 1
  - `mapTileType`: 'SATELLITE'
- **Assertions** :
  - `prisma.userPreferences.create` appele avec `{ data: { userId: 1, mapTileType: 'SATELLITE' } }`
  - Retourne `{ success: true, data: mockPreferences }`

#### Test 2.3 : Gestion d'erreur
- **Mock** : `userPreferences.findFirst()` lance une erreur `'DB Error'`
- **Resultat attendu** : `{ success: false, error: 'DB Error' }`

### 3. updateUserPreferences (4 tests)

#### Test 3.1 : Mise a jour reussie
- **Donnees entree** : `{ mapTileType: 'STANDARD' }`
- **Mock** :
  - `userPreferences.findFirst()` retourne preferences existantes
  - `userPreferences.update()` retourne preferences mises a jour
- **Assertions** :
  - `prisma.userPreferences.update` appele avec `{ where: { id: 1 }, data: { mapTileType: 'STANDARD', updatedAt: expect.any(Date) } }`
  - Retourne `{ success: true, data: updatedPrefs }`

#### Test 3.2 : Creation si preferences inexistantes
- **Scenario** : Aucune preference n'existe lors de l'update
- **Mock** : 
  - `userPreferences.findFirst()` retourne `null`
  - `userPreferences.create()` retourne nouvelles preferences
- **Assertions** :
  - `prisma.userPreferences.create` appele avec donnees fournies
  - Retourne `{ success: true, data: newPrefs }`

#### Test 3.3 : Valeur par defaut mapTileType lors de creation
- **Scenario** : Creation sans mapTileType specifie
- **Mock** : `userPreferences.findFirst()` retourne `null`
- **Assertions** :
  - `prisma.userPreferences.create` appele avec `{ data: { userId: 1, mapTileType: 'SATELLITE' } }`

#### Test 3.4 : Gestion d'erreur update
- **Mock** : `userPreferences.update()` lance une erreur `'Update failed'`
- **Resultat attendu** : `{ success: false, error: 'Update failed' }`

#### Test 3.5 : Gestion d'erreur creation
- **Mock** : `userPreferences.create()` lance une erreur `'Creation failed'`
- **Resultat attendu** : `{ success: false, error: 'Creation failed' }`

## Resultats des Tests

- **Total** : 11 tests
- **Reussis** : 11
- **Echoues** : 0
- **Couverture** : 100%

## Dependances

- Jest
- @prisma/client (mocke)
- electron (ipcMain mocke)

## Notes Techniques

### Pattern Singleton par Utilisateur
- Une seule ligne de preferences par utilisateur (userId: 1)
- Creation automatique au premier `get` si inexistante
- Pas de suppression de preferences

### Valeurs Par Defaut
| Champ | Valeur par defaut |
|-------|-------------------|
| userId | 1 |
| mapTileType | 'SATELLITE' |

### Types de Tuiles Carte
- **SATELLITE** : Vue satellite (valeur par defaut)
- **STANDARD** : Vue standard
- Autres types possibles selon configuration

### Format de Retour
Tous les handlers retournent un objet standardise :
- **Succes** : `{ success: true, data: ... }`
- **Erreur** : `{ success: false, error: 'message' }`

### Gestion de la Creation
- `getUserPreferences` verifie l'existence par `userId`
- `updateUserPreferences` cree si inexistant, sinon met a jour
- Transparent pour l'utilisateur

## Commandes d'Execution

```bash
# Executer tous les tests preferences
npm test -- tests/preferencesHandlers.test.js

# Executer en mode watch
npm test -- --watch tests/preferencesHandlers.test.js

# Avec couverture
npm test -- --coverage tests/preferencesHandlers.test.js
```