# Fiche de Tests - employeeHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/employeeHandlers.js`
- **Fichier de test** : `tests/employeeHandlers.test.js`
- **Nombre de tests** : 19

## Description du Module

Le handler `employeeHandlers` gère la gestion des employés de l'organisation. Il permet de créer, lire, mettre à jour et supprimer des employés, avec validation des emails et gestion des relations avec les équipes.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `employee:list` | handle | Récupère tous les employés |
| `employee:create` | handle | Crée un nouvel employé |
| `employee:update` | handle | Met à jour un employé existant |
| `employee:delete` | handle | Supprime un employé |

### Format de Retour

Tous les handlers retournent un objet avec le format standardisé :
- **Succès** : `{ success: true, data: ... }`
- **Erreur** : `{ success: false, error: "message" }`

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('@prisma/client', () => {
  const mockPrismaInstance = {
    employee: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  return {
    PrismaClient: jest.fn(() => mockPrismaInstance),
  };
});
jest.mock('electron')
```

- **PrismaClient** : Mock de la base de données avec les opérations CRUD

### Structure des Tests

```
employeeHandlers (19 tests)
├── Handler Registration (4 tests)
├── employee:list (2 tests)
├── employee:create (7 tests)
├── employee:update (4 tests)
└── employee:delete (2 tests)
```

## Cas de Tests Détaillés

### 1. employee:list (2 tests)

#### Test 1.1 : Liste des employés réussie
- **Mock Prisma** : `employee.findMany()` retourne des employés avec équipes
- **Options** : `{ include: { teams: true }, orderBy: { lastName: 'asc' } }`
- **Résultat attendu** : `{ success: true, data: mockEmployees }`
- **Assertions** :
  - Retourne `{ success: true, data: [...] }` avec les employés
  - `findMany` appelé avec include et orderBy

#### Test 1.2 : Gestion d'erreur
- **Mock Prisma** : `employee.findMany()` lance une erreur "DB Error"
- **Résultat attendu** : `{ success: false, error: 'DB Error' }`

### 2. employee:create (7 tests)

#### Test 2.1 : Création réussie
- **Données** : 
  ```javascript
  {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@test.com',
    phone: '123456789'
  }
  ```
- **Résultat attendu** : `{ success: true, data: mockEmployee }`
- **Assertions** :
  - `prisma.employee.create` appelé avec les données

#### Test 2.2 : Trim des espaces
- **Données** :
  ```javascript
  {
    firstName: '  John  ',
    lastName: '  Doe  ',
    email: 'john@test.com',
    phone: '  123  '
  }
  ```
- **Assertions** : Données trimées passées à Prisma (firstName: 'John', etc.)

#### Test 2.3 : Validation - prénom manquant
- **Données** : `{ lastName: 'Doe', email: 'john@test.com' }`
- **Résultat attendu** : `{ success: false, error: 'Le prénom et le nom sont obligatoires' }`
- **Assertion** : `prisma.employee.create` non appelé

#### Test 2.4 : Validation - nom manquant
- **Données** : `{ firstName: 'John', email: 'john@test.com' }`
- **Résultat attendu** : `{ success: false, error: 'Le prénom et le nom sont obligatoires' }`

#### Test 2.5 : Validation - email invalide
- **Données** : `{ firstName: 'John', lastName: 'Doe', email: 'invalid-email' }`
- **Résultat attendu** : `{ success: false, error: 'Email invalide' }`

#### Test 2.6 : Email null accepté
- **Données** : `{ firstName: 'John', lastName: 'Doe', email: null }`
- **Résultat attendu** : `{ success: true, ... }`
- **Note** : L'email peut être null (optionnel)

#### Test 2.7 : Email en double (code P2002)
- **Mock Prisma** : `create()` rejette avec `error.code = 'P2002'`
- **Résultat attendu** : `{ success: false, error: 'Cet email est déjà utilisé' }`

### 3. employee:update (4 tests)

#### Test 3.1 : Mise à jour réussie
- **Appel** : `handlers['employee:update'](event, 1, { firstName: 'John', lastName: 'Doe', email: 'newemail@test.com', phone: '987654321' })`
- **Note** : L'ID est passé en 2ème argument, les données en 3ème
- **Résultat attendu** : `{ success: true, data: mockEmployee }`
- **Assertions** :
  - `prisma.employee.update` appelé avec `{ where: { id: 1 }, data: {...} }`

#### Test 3.2 : Validation - prénom manquant
- **Données** : `{ lastName: 'Doe' }`
- **Résultat attendu** : `{ success: false, error: 'Le prénom et le nom sont obligatoires' }`

#### Test 3.3 : Validation - email invalide
- **Données** : `{ firstName: 'John', lastName: 'Doe', email: 'invalid' }`
- **Résultat attendu** : `{ success: false, error: 'Email invalide' }`

#### Test 3.4 : Email en double (code P2002)
- **Mock Prisma** : `update()` rejette avec `error.code = 'P2002'`
- **Résultat attendu** : `{ success: false, error: 'Cet email est déjà utilisé' }`

### 4. employee:delete (2 tests)

#### Test 4.1 : Suppression réussie
- **Appel** : `handlers['employee:delete'](event, 1)`
- **Actions** :
  1. `prisma.employee.update` pour retirer des équipes : `{ where: { id: 1 }, data: { teams: { set: [] } } }`
  2. `prisma.employee.delete` : `{ where: { id: 1 } }`
- **Résultat attendu** : `{ success: true }`

#### Test 4.2 : Gestion d'erreur
- **Mock Prisma** : `delete()` rejette avec "Delete failed"
- **Résultat attendu** : `{ success: false, error: 'Delete failed' }`

## Résultats des Tests

- **Total** : 19 tests
- **Réussis** : 19
- **Échoués** : 0
- **Couverture** : 95.5%

## Dépendances

- Jest
- @prisma/client (mocké via `jest.fn()`)
- electron (ipcMain.handle mocké)

## Notes Techniques

### Format de Retour Standardisé
- **Succès** : `{ success: true, data: ... }` ou `{ success: true }`
- **Erreur** : `{ success: false, error: "message" }`

### Messages d'Erreur (en français)
- `"Le prénom et le nom sont obligatoires"` - validation champs requis
- `"Email invalide"` - format email incorrect
- `"Cet email est déjà utilisé"` - unicité email (code Prisma P2002)

### Validation
- **Champs obligatoires** : firstName, lastName
- **Champ optionnel** : email (peut être null), phone
- **Trim** : Appliqué sur firstName, lastName, phone
- **Unicité** : Email doit être unique (géré par Prisma P2002)

### Signature des Handlers
- `employee:list()` - sans paramètres
- `employee:create(event, data)` - data contient les champs
- `employee:update(event, id, data)` - id séparé des données
- `employee:delete(event, id)` - id en paramètre

### Relations
- Un employé peut appartenir à plusieurs équipes (many-to-many)
- À la suppression : `update({ where: { id }, data: { teams: { set: [] } } })` puis `delete`

## Commandes d'Exécution

```bash
# Exécuter tous les tests employee
npm test -- employeeHandlers.test.js

# Exécuter en mode watch
npm test -- --watch employeeHandlers.test.js

# Avec couverture
npm test -- --coverage employeeHandlers.test.js
```
