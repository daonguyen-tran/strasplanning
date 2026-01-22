# Fiche de Tests - dbHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/dbHandlers.js`
- **Fichier de test** : `tests/dbHandlers.test.js`
- **Nombre de tests** : 14

## Description du Module

Le handler `dbHandlers` gère les opérations génériques sur la base de données, notamment les tests de connexion et l'accès direct à la base de données via Prisma.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `db:createTest` | handle | Crée un enregistrement de test |
| `db:getTests` | handle | Récupère tous les enregistrements de test |
| `db:getTest` | handle | Récupère un enregistrement de test par nom |

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('@prisma/client')
jest.mock('electron')
```

- **PrismaClient** : Mock de la base de données

### Structure des Tests

```
dbHandlers (14 tests)
├── Handler Registration (3 tests)
├── db:createTest (3 tests)
├── db:getTests (4 tests)
└── db:getTest (4 tests)
```

## Cas de Tests Détaillés

### 1. Handler Registration (3 tests)

#### Test 1.1 : Enregistrement de db:createTest
- **Objectif** : Vérifier que le handler est enregistré sur ipcMain
- **Assertions** : `ipcMain.handle` appelé avec `'db:createTest'`

#### Test 1.2 : Enregistrement de db:getTests
- **Objectif** : Vérifier que le handler est enregistré sur ipcMain
- **Assertions** : `ipcMain.handle` appelé avec `'db:getTests'`

#### Test 1.3 : Enregistrement de db:getTest
- **Objectif** : Vérifier que le handler est enregistré sur ipcMain
- **Assertions** : `ipcMain.handle` appelé avec `'db:getTest'`

### 2. db:createTest (3 tests)

#### Test 2.1 : Création réussie
- **Données** : `testName = 'test-name'`
- **Mock Prisma** : `test.create()` retourne `{ id: 1, name: testName }`
- **Assertions** :
  - `prisma.test.create` appelé avec `{ data: { name: testName } }`
  - Retourne `{ success: true }`

#### Test 2.2 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 2.3 : Erreur à la création
- **Mock Prisma** : `test.create()` rejette avec `'Creation failed'`
- **Résultat attendu** : `{ success: false, error: 'Creation failed' }`

### 3. db:getTests (4 tests)

#### Test 3.1 : Récupération de tous les tests
- **Mock Prisma** : `test.findMany()` retourne un tableau de tests
- **Résultat attendu** : `{ success: true, data: mockTests }`
- **Assertions** :
  - Retourne un tableau de 2 éléments
  - Chaque élément contient id, name

#### Test 3.2 : Liste vide
- **Mock Prisma** : `test.findMany()` retourne `[]`
- **Résultat attendu** : `{ success: true, data: [] }`

#### Test 3.3 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 3.4 : Erreur de requête
- **Mock Prisma** : `test.findMany()` rejette avec `'Query failed'`
- **Résultat attendu** : `{ success: false, error: 'Query failed' }`

### 4. db:getTest (4 tests)

#### Test 4.1 : Récupération d'un test par nom
- **Données** : `name = 'test1'`
- **Mock Prisma** : `test.findUnique()` retourne `{ id: 1, name: 'test1' }`
- **Assertions** :
  - `prisma.test.findUnique` appelé avec `{ where: { name: 'test1' } }`
  - Retourne `{ success: true, data: mockTest }`

#### Test 4.2 : Test inexistant
- **Mock Prisma** : `test.findUnique()` retourne `null`
- **Résultat attendu** : `{ success: true, data: null }`

#### Test 4.3 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 4.4 : Erreur de requête
- **Mock Prisma** : `test.findUnique()` rejette avec `'Query failed'`
- **Résultat attendu** : `{ success: false, error: 'Query failed' }`

## Résultats des Tests

- **Total** : 14 tests
- **Réussis** : 14
- **Échoués** : 0
- **Couverture** : 100%

## Dépendances

- Jest
- @prisma/client (mocké)
- electron (ipcMain mocké)

## Notes Techniques

### Simplicité
- Handlers très simples : proxy vers Prisma
- Pas de validation métier
- Pas de transformation des données

### Usage Attendu
Ces handlers semblent être des exemples de démonstration plutôt que des fonctionnalités de production. Ils montrent comment :
- Créer des handlers IPC
- Interagir avec Prisma
- Structurer les tests

### Points d'Amélioration Potentiels
- Ajouter pagination pour `db:get-tests`
- Ajouter validation du nom (longueur, caractères)
- Ajouter gestion d'erreurs avec messages utilisateur
- Ajouter filtres/tri pour `db:get-tests`

## Commandes d'Exécution

```bash
# Exécuter tous les tests db
npm test -- dbHandlers.test.js

# Exécuter en mode watch
npm test -- --watch dbHandlers.test.js

# Avec couverture
npm test -- --coverage dbHandlers.test.js
```
