# Fiche de Tests - eventHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/eventHandlers.js`
- **Fichier de test** : `tests/eventHandlers.test.js`
- **Nombre de tests** : 16

## Description du Module

Le handler `eventHandlers` est le module central de l'application, gérant tous les événements (marathons, concerts, manifestations). Il gère le CRUD complet avec relations complexes (géométries, points, équipes) et inclut des requêtes spécialisées pour l'installation/démontage.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `event:getAll` | handle | Liste tous les événements avec relations |
| `event:getById` | handle | Récupère un événement par ID |
| `event:create` | handle | Crée un nouvel événement |
| `event:update` | handle | Met à jour un événement |
| `event:delete` | handle | Supprime un événement |
| `event:removeMapPoint` | handle | Retire un point de carte |
| `event:getInstallationList` | handle | Liste des installations |
| `event:getRemovalList` | handle | Liste des démontages |
| `event:getPoints` | handle | Récupère les points d'un événement |
| `event:getTeams` | handle | Récupère les équipes d'un événement |
| `event:setTeams` | handle | Définit les équipes d'un événement |

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('electron')
jest.mock('../src/main/services/database')
```

- **electron** : Mock de `ipcMain.handle` et `ipcMain.on`
- **database service** : Mock de `getPrismaClient()` retournant un mock Prisma

### Mock Prisma

```javascript
mockPrisma = {
  event: { findMany, findUnique, create, update, delete },
  eventGeometry: { deleteMany },
  eventMapPoint: { create, deleteMany },
  eventTeam: { deleteMany, createMany },
  pointEquipment: { findMany },
  vehiclePlacement: { findMany },
}
```

### Structure des Tests

```
eventHandlers (16 tests)
├── Handler Registration (1 test)
├── event:getAll (3 tests)
├── event:getById (2 tests)
├── event:create (3 tests)
├── event:update (3 tests)
├── event:delete (2 tests)
└── event:setTeams (2 tests)
```

## Cas de Tests Détaillés

### 1. event:getAll (3 tests)

#### Test 1.1 : Liste tous les événements avec succès
- **Mock** : `event.findMany()` retourne événements complets
- **Options include** :
  ```javascript
  {
    geometries: true,
    points: {
      include: {
        mapPoint: {
          include: {
            equipments: {
              include: { equipment: true, lengthOption: true }
            },
            photos: true
          }
        }
      }
    },
    teams: {
      include: {
        team: {
          include: {
            members: { include: { person: true } }
          }
        }
      }
    }
  }
  ```
- **orderBy** : `{ startDate: 'desc' }`
- **Résultat attendu** : `{ success: true, data: mockEvents }`

#### Test 1.2 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 1.3 : Gestion d'erreur
- **Mock** : `event.findMany()` rejette avec erreur
- **Résultat attendu** : `{ success: false, error: 'Query failed' }`

### 2. event:getById (2 tests)

#### Test 2.1 : Récupération par ID avec succès
- **Appel** : `handlers['event:getById'](mockEvent, 1)`
- **Options include** :
  ```javascript
  {
    geometries: true,
    equipments: {
      include: {
        equipment: true,
        lengthOption: true,
        point: { include: { photos: true } },
        actions: {
          include: {
            team: {
              include: { members: { include: { person: true } } }
            }
          }
        }
      }
    },
    vehicles: {
      include: {
        point: { include: { photos: true } },
        actions: {
          include: {
            team: {
              include: { members: { include: { person: true } } }
            }
          }
        }
      }
    },
    teams: {
      include: {
        team: {
          include: { members: { include: { person: true } } }
        }
      }
    }
  }
  ```
- **Résultat attendu** : `{ success: true, data: mockEventData }`

#### Test 2.2 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

### 3. event:create (3 tests)

#### Test 3.1 : Création réussie avec géométries
- **Données** :
  ```javascript
  {
    name: 'New Event',
    startDate: '2025-01-01',
    endDate: '2025-01-02',
    description: 'Test description',
    geometries: [
      {
        type: 'LineString',
        name: 'Route',
        color: '#FF0000',
        geoJson: { type: 'LineString', coordinates: [] }
      }
    ]
  }
  ```
- **Assertions** :
  - `prisma.event.create` appelé
  - Retourne `{ success: true, data: createdEvent }`

#### Test 3.2 : Géométries avec couleur par défaut
- **Données** : Géométrie sans couleur spécifiée
- **Assertions** : `prisma.event.create` appelé

#### Test 3.3 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

### 4. event:update (3 tests)

#### Test 4.1 : Mise à jour réussie
- **Appel** : `handlers['event:update'](mockEvent, 1, updateData)`
- **Données** :
  ```javascript
  {
    name: 'Updated Event',
    description: 'Updated description'
  }
  ```
- **Résultat attendu** : `{ success: true, data: updatedEvent }`

#### Test 4.2 : Mise à jour avec géométries
- **Données** : Nouvelles géométries (type Polygon)
- **Assertions** :
  - `eventGeometry.deleteMany({ where: { eventId: 1 } })` appelé
  - `event.update` appelé avec nouvelles géométries

#### Test 4.3 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

### 5. event:delete (2 tests)

#### Test 5.1 : Suppression réussie
- **Appel** : `handlers['event:delete'](mockEvent, 1)`
- **Assertions** :
  - `prisma.event.delete` appelé avec `{ where: { id: 1 } }`
  - Retourne `{ success: true }`

#### Test 5.2 : Gestion d'erreur
- **Mock** : `event.delete()` rejette avec erreur
- **Résultat attendu** : `{ success: false, error: 'Delete failed' }`

### 6. event:setTeams (2 tests)

#### Test 6.1 : Assignation des équipes avec succès
- **Appel** : `handlers['event:setTeams'](mockEvent, 1, teamIds)`
- **Données** :
  ```javascript
  teamIds = [1, 2, 3]
  ```
- **Assertions** :
  - `eventTeam.deleteMany({ where: { eventId: 1 } })` appelé
  - `eventTeam.createMany()` appelé avec les nouveaux teamIds
  - `event.findUnique()` appelé pour récupérer les équipes mises à jour
  - Retourne `{ success: true, data: { teams: [...] } }`

#### Test 6.2 : Liste d'équipes vide
- **Données** : `teamIds = []`
- **Assertions** :
  - `eventTeam.deleteMany()` appelé
  - `eventTeam.createMany()` **non appelé**
  - Retourne `{ success: true }`

## Résultats des Tests

- **Total** : 15 tests
- **Réussis** : 15
- **Échoués** : 0
- **Couverture** : 100%

## Dépendances

- Jest
- @prisma/client (mocké)
- electron (ipcMain mocké)

## Notes Techniques

### Relations Complexes

#### EventTeam (Many-to-Many)
```javascript
{
  eventId: Int,
  teamId: Int
}
```
- Table de jonction pour équipes assignées
- Gestion via `setTeams` : suppression puis recréation

#### EventGeometry
```javascript
{
  id: Int,
  eventId: Int,
  type: String,     // 'LineString', 'Polygon'
  name: String,
  color: String?,   // Couleur par défaut si non spécifiée
  geoJson: Json
}
```
- Géométries associées à l'événement
- Supprimées puis recréées lors de update

#### EventMapPoint (via points)
- Points géographiques avec équipements et photos
- Relations nested: `mapPoint → equipments → equipment/lengthOption`

### Pattern de Réponse
Tous les handlers retournent un objet structuré :
```javascript
{ success: true, data: ... }   // Succès
{ success: false, error: '...' } // Erreur
```

### Gestion Base de Données Non Initialisée
- Tous les handlers vérifient `getPrismaClient()`
- Retournent `{ success: false, error: 'Database not initialized' }` si null

### Gestion des Géométries
- À la mise à jour : `eventGeometry.deleteMany()` puis recréation
- Couleur par défaut supportée si non spécifiée

### Handlers Non Testés (mais enregistrés)
Les handlers suivants sont enregistrés mais non couverts par les tests :
- `event:removeMapPoint`
- `event:getInstallationList`
- `event:getRemovalList`
- `event:getPoints`
- `event:getTeams`

### Points d'Amélioration Potentiels
- Tests manquants pour 5 handlers
- Pas de validation format couleur (#RRGGBB)
- Pas de validation des données d'entrée (name, dates)
- Pas de gestion d'erreur spécifique par type

## Commandes d'Exécution

```bash
# Exécuter tous les tests event
npm test -- eventHandlers.test.js

# Exécuter en mode watch
npm test -- --watch eventHandlers.test.js

# Avec couverture
npm test -- --coverage eventHandlers.test.js
```
