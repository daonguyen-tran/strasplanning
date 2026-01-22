# Fiche de Tests - equipmentHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/equipmentHandlers.js`
- **Fichier de test** : `tests/equipmentHandlers.test.js`
- **Nombre de tests** : 15

## Description du Module

Le handler `equipmentHandlers` gère le catalogue des équipements disponibles pour les événements. Il permet de récupérer tous les équipements, de filtrer par ID ou catégorie, et inclut automatiquement les longueurs disponibles.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `equipment:getAll` | handle | Récupère tous les équipements |
| `equipment:getById` | handle | Récupère un équipement par ID |
| `equipment:getByCategory` | handle | Récupère les équipements d'une catégorie |

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('electron')
jest.mock('../src/main/services/database')
```

- **getPrismaClient** : Mock du service database avec relations (lengths)

### Structure des Tests

```
equipmentHandlers (17 tests)
├── Handler Registration (3 tests)
├── equipment:getAll (4 tests)
├── equipment:getById (4 tests)
└── equipment:getByCategory (4 tests)
```

## Cas de Tests Détaillés

### 1. equipment:getAll (4 tests)

#### Test 1.1 : Récupération de tous les équipements avec lengths
- **Mock** : `equipment.findMany()` retourne équipements avec lengths
- **Options include** : `{ lengths: { orderBy: { lengthMeters: 'asc' } } }`
- **Options orderBy** : `{ name: 'asc' }`
- **Données attendues** :
  ```javascript
  [
    {
      id: 1,
      name: 'Barrière',
      category: 'SECURITY',
      lengths: [
        { id: 1, lengthMeters: 2 },
        { id: 2, lengthMeters: 3 }
      ]
    }
  ]
  ```
- **Assertions** :
  - Retourne `{ success: true, data: [...] }`
  - Chaque équipement contient lengths

#### Test 1.2 : Liste vide
- **Mock** : `equipment.findMany()` retourne `[]`
- **Résultat attendu** : `{ success: true, data: [] }`

#### Test 1.3 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 1.4 : Gestion d'erreur
- **Mock** : `equipment.findMany()` lance une erreur
- **Résultat attendu** : `{ success: false, error: 'Query failed' }`

### 2. equipment:getById (4 tests)

#### Test 2.1 : Récupération par ID existant
- **Données** : `id: 1`
- **Mock** : `equipment.findUnique()` retourne l'équipement
- **Assertions** :
  - `prisma.equipment.findUnique` appelé avec `{ where: { id: 1 }, include: { lengths: { orderBy: { lengthMeters: 'asc' } } } }`
  - Retourne `{ success: true, data: {...} }`

#### Test 2.2 : Équipement introuvable
- **Données** : `id: 999`
- **Mock** : `equipment.findUnique()` retourne `null`
- **Résultat attendu** : `{ success: true, data: null }`

#### Test 2.3 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 2.4 : Gestion d'erreur
- **Mock** : `equipment.findUnique()` lance une erreur
- **Résultat attendu** : `{ success: false, error: 'Query failed' }`

### 3. equipment:getByCategory (4 tests)

#### Test 3.1 : Récupération par catégorie
- **Données** : `category: 'SECURITY'`
- **Mock** : `equipment.findMany()` retourne équipements filtrés
- **Assertions** :
  - `prisma.equipment.findMany` appelé avec `{ where: { category: 'SECURITY' }, include: { lengths: { orderBy: { lengthMeters: 'asc' } } }, orderBy: { name: 'asc' } }`
  - Retourne `{ success: true, data: [...] }`

#### Test 3.2 : Catégorie vide
- **Données** : `category: 'NONEXISTENT'`
- **Mock** : `equipment.findMany()` retourne `[]`
- **Résultat attendu** : `{ success: true, data: [] }`

#### Test 3.3 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 3.4 : Gestion d'erreur
- **Mock** : `equipment.findMany()` lance une erreur
- **Résultat attendu** : `{ success: false, error: 'Query failed' }`

## Résultats des Tests

- **Total** : 15 tests
- **Réussis** : 15
- **Échoués** : 0
- **Couverture** : 100%

## Dépendances

- Jest
- ../src/main/services/database (getPrismaClient mocké)
- electron (ipcMain mocké)

## Notes Techniques

### Structure des Données

#### Equipment
```javascript
{
  id: Int,
  name: String,
  category: String,
  lengths: Length[]
}
```

#### Length
```javascript
{
  id: Int,
  lengthMeters: Float
}
```

### Catégories d'Équipement
- **BARRIERES** : Barrières de sécurité
- **SIGNALETIQUE** : Panneaux et signalisation
- **ECLAIRAGE** : Matériel d'éclairage
- **CONES** : Cônes de signalisation
- Autres catégories selon configuration

### Include Systématique
- lengths incluses dans toutes les requêtes avec tri par `lengthMeters` ascendant
- Équipements triés par nom (`orderBy: { name: 'asc' }`)
- Pas d'option pour désactiver l'include

### Gestion des Introuvables
- `getById` introuvable : `{ success: true, data: null }`
- `getByCategory` vide : `{ success: true, data: [] }`
- Pattern "pas trouvé = valeur vide avec success: true"

### Points d'Amélioration Potentiels
- Pas de pagination (peut être lourd avec beaucoup d'équipements)
- Tri par nom fixe (non configurable)
- Pas de filtres combinés (ex: catégorie + nom)
- Pas de validation de l'enum catégorie
- lengths toujours incluses (pas optimal si non nécessaire)

## Commandes d'Exécution

```bash
# Exécuter tous les tests equipment
npm test -- equipmentHandlers.test.js

# Exécuter en mode watch
npm test -- --watch equipmentHandlers.test.js

# Avec couverture
npm test -- --coverage equipmentHandlers.test.js
```
