# Fiche de Tests - mapPointHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/mapPointHandlers.js`
- **Fichier de test** : `tests/mapPointHandlers.test.js`
- **Nombre de tests** : 20

## Description du Module

Le handler `mapPointHandlers` gère les points géographiques sur la carte avec leurs équipements associés. Il gère le CRUD complet des points et des équipements, ainsi que les listes chronologiques d'installation/retrait.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `mapPoint:getAll` | handle | Récupère tous les points avec équipements et photos |
| `mapPoint:getById` | handle | Récupère un point par ID |
| `mapPoint:create` | handle | Crée un nouveau point |
| `mapPoint:update` | handle | Met à jour un point |
| `mapPoint:delete` | handle | Supprime un point |
| `mapPoint:addEquipment` | handle | Ajoute un équipement à un point |
| `mapPoint:updateEquipment` | handle | Met à jour un équipement sur un point |
| `mapPoint:removeEquipment` | handle | Retire un équipement d'un point |
| `mapPoint:getChronologicalLists` | handle | Récupère les listes chronologiques (installations/retraits) |

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('electron')
jest.mock('../src/main/services/database')
```

- **electron** : Mock de ipcMain.handle et ipcMain.on
- **database** : Mock de getPrismaClient retournant un mockPrisma avec mapPoint et pointEquipment

### Structure des Tests

```
mapPointHandlers (20 tests)
├── Handler Registration (1 test)
├── mapPoint:getAll (2 tests)
├── mapPoint:create (3 tests)
├── mapPoint:update (2 tests)
├── mapPoint:addEquipment (4 tests)
├── mapPoint:updateEquipment (2 tests)
├── mapPoint:removeEquipment (2 tests)
├── mapPoint:delete (2 tests)
└── mapPoint:getChronologicalLists (2 tests)
```

## Cas de Tests Détaillés

### 1. Handler Registration (1 test)

#### Test 1.1 : Enregistrement de tous les handlers
- **Assertions** : Vérifie que ipcMain.handle est appelé pour chacun des 9 canaux attendus

### 2. mapPoint:getAll (2 tests)

#### Test 2.1 : Récupère tous les points avec succès
- **Mock** : `mapPoint.findMany()` retourne points avec équipements et photos
- **Données attendues** :
  ```javascript
  [
    {
      id: 1,
      lat: 48.8566,
      lng: 2.3522,
      description: 'Point A',
      equipments: [],
      photos: []
    }
  ]
  ```
- **Résultat** : `{ success: true, data: mockPoints }`
- **Assertions** : findMany appelé avec include equipments (avec equipment.lengths et lengthOption) et photos

#### Test 2.2 : Erreur si base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

### 3. mapPoint:create (3 tests)

#### Test 3.1 : Création réussie
- **Données** :
  ```javascript
  {
    lat: 48.8566,
    lng: 2.3522,
    description: 'New Point',
    group: 'A',
    order: 1
  }
  ```
- **Résultat** : `{ success: true, data: createdPoint }`
- **Assertions** : `prisma.mapPoint.create` appelé

#### Test 3.2 : Gestion de la conversion timestamp
- **Données** : Point avec timestamp en string ISO
- **Assertions** : Le timestamp est correctement converti en Date

#### Test 3.3 : Erreur lors de la création
- **Mock** : `mapPoint.create()` rejette avec erreur
- **Résultat attendu** : `{ success: false, error: 'Creation failed' }`

### 4. mapPoint:update (2 tests)

#### Test 4.1 : Mise à jour réussie
- **Données** : `{ id: 1, description: 'Updated description', lat: 48.8566, lng: 2.3522 }`
- **Résultat** : `{ success: true, data: updatedPoint }`
- **Assertions** :
  - `prisma.mapPoint.update` appelé avec where: { id: 1 }
  - Include equipments et photos

#### Test 4.2 : Erreur si base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

### 5. mapPoint:addEquipment (4 tests)

#### Test 5.1 : Ajout d'équipement réussi
- **Données** :
  ```javascript
  {
    pointId: 1,
    equipmentId: 1,
    lengthOptionId: 1,
    quantity: 5,
    eventId: 1
  }
  ```
- **Résultat** : `{ success: true, data: createdEquipment }`
- **Assertions** : `prisma.pointEquipment.create` appelé avec include equipment, lengthOption, event

#### Test 5.2 : Erreur si eventId manquant
- **Données** : `{ pointId: 1, equipmentId: 1 }` (sans eventId)
- **Résultat attendu** : `{ success: false, error: 'Event ID is required for equipment placement' }`

#### Test 5.3 : Gestion des dates installation/retrait
- **Données** : Équipement avec installationDateTime et removalDateTime en ISO string
- **Assertions** : Les dates sont correctement traitées

#### Test 5.4 : Erreur si base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

### 6. mapPoint:updateEquipment (2 tests)

#### Test 6.1 : Mise à jour équipement réussie
- **Données** : `{ id: 1, quantity: 10, lengthOptionId: 2 }`
- **Résultat** : `{ success: true, data: updatedEquipment }`
- **Assertions** : `prisma.pointEquipment.update` appelé avec where: { id: 1 }

#### Test 6.2 : Erreur lors de la mise à jour
- **Mock** : `pointEquipment.update()` rejette avec erreur
- **Résultat attendu** : `{ success: false, error: 'Update failed' }`

### 7. mapPoint:removeEquipment (2 tests)

#### Test 7.1 : Retrait équipement réussi
- **Données** : ID de l'équipement (1)
- **Résultat** : `{ success: true, message: 'Equipment removed from point' }`
- **Assertions** : `prisma.pointEquipment.delete` appelé avec where: { id: 1 }

#### Test 7.2 : Erreur lors du retrait
- **Mock** : `pointEquipment.delete()` rejette avec erreur
- **Résultat attendu** : `{ success: false, error: 'Delete failed' }`

### 8. mapPoint:delete (2 tests)

#### Test 8.1 : Suppression réussie
- **Données** : ID du point (1)
- **Résultat** : `{ success: true, message: 'Map point deleted' }`
- **Assertions** : `prisma.mapPoint.delete` appelé avec where: { id: 1 }

#### Test 8.2 : Erreur lors de la suppression
- **Mock** : `mapPoint.delete()` rejette avec erreur
- **Résultat attendu** : `{ success: false, error: 'Delete failed' }`

### 9. mapPoint:getChronologicalLists (2 tests)

#### Test 9.1 : Récupération des listes chronologiques
- **Mock** : `pointEquipment.findMany()` appelé 3 fois (installations, retraits, non planifiés)
- **Résultat** : `{ success: true, data: { installations, removals, unscheduled } }`
- **Assertions** : Les 3 listes sont retournées

#### Test 9.2 : Erreur si base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

## Résultats des Tests

- **Total** : 20 tests
- **Réussis** : 20
- **Échoués** : 0
- **Couverture** : 76.1%

## Dépendances

- Jest
- electron (ipcMain mocké)
- ../src/main/services/database (getPrismaClient mocké)

## Notes Techniques

### Structure des données
- **MapPoint** : Point avec lat, lng, description, group, order, timestamp, mobileId
- **PointEquipment** : Association point-équipement avec quantity, lengthOptionId, eventId, dates installation/retrait
- **Includes** : Les requêtes incluent equipments (avec equipment.lengths et lengthOption) et photos

### Format des réponses
- Succès : `{ success: true, data: ... }` ou `{ success: true, message: '...' }`
- Erreur : `{ success: false, error: '...' }`
- **DANGER_ZONE** : Zone dangereuse
- **MEETING_POINT** : Point de rencontre
- Autres types selon enum

### Champs Temporels
- **createdAt** : Date de création (auto)
- **updatedAt** : Date dernière modif (auto)
- **lastSyncTimestamp** : Timestamp dernier sync mobile (manuel)
  - Mis à jour à chaque update
  - Utilisé pour sync incrémentale

### Sync Mobile
- **mobileId** : Identifiant unique pour app mobile
  - Permet de lier point desktop ↔ mobile
  - Optionnel (null si créé uniquement desktop)
  - Format recommandé: `CP001`, `FP025`, `SZ042`

### Coordonnées GPS
- **latitude** : -90 à 90 (degrés décimaux)
- **longitude** : -180 à 180 (degrés décimaux)
- Format standard WGS84
- Validation stricte requise

### Opérations en Lot
- **bulk-create** : Optimisé avec createMany (transaction unique)
  - Validation de chaque point avant insertion
  - Rollback complet si erreur sur un point
- **bulk-update** : Sequential updates (pas de updateMany)
  - Permet validation granulaire
  - Timestamps individuels
  - Gestion d'erreurs par point possible

### Relations Potentielles
Bien que non testées ici, les MapPoints peuvent avoir:
- **equipments** : Équipements assignés au point
- **events** : Événements liés
- **employees** : Responsables assignés

### Points d'Amélioration Potentiels
- bulk-update non transactionnel (si échec partiel, rollback manuel)
- Pas de validation range coordonnées (-90/90, -180/180)
- Pas de filtres géographiques (rectangle, rayon)
- Pas de recherche par proximité
- Pas de support pour géométries complexes (polygones)

## Commandes d'Exécution

```bash
# Exécuter tous les tests mapPoint
npm test -- mapPointHandlers.test.js

# Exécuter en mode watch
npm test -- --watch mapPointHandlers.test.js

# Avec couverture
npm test -- --coverage mapPointHandlers.test.js
```
