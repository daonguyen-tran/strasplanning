# Fiche de Tests - attentionPointHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/attentionPointHandlers.js`
- **Fichier de test** : `tests/attentionPointHandlers.test.js`
- **Nombre de tests** : 6

## Description du Module

Le handler `attentionPointHandlers` gère les points d'attention sur la carte. Ces points permettent de marquer des zones nécessitant une attention particulière lors d'événements (dangers, obstacles, zones sensibles).

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `attentionPoint:getAll` | handle | Récupère tous les points d'attention |
| `attentionPoint:getByEvent` | handle | Récupère les points d'un événement |
| `attentionPoint:create` | handle | Crée un nouveau point d'attention |
| `attentionPoint:update` | handle | Met à jour un point d'attention |
| `attentionPoint:delete` | handle | Supprime un point d'attention |

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('electron')
jest.mock('../src/main/services/database')
```

- **database service** : Mock de getPrismaClient()
- **PrismaClient** : Mock avec attentionPoint (findMany, findUnique, create, update, delete)

### Structure des Tests

```
attentionPointHandlers (6 tests)
├── attentionPoint:getAll (1 test)
├── attentionPoint:getByEvent (1 test)
├── attentionPoint:create (2 tests)
├── attentionPoint:update (1 test)
└── attentionPoint:delete (1 test)
```

## Cas de Tests Détaillés

### 1. attentionPoint:getAll (1 test)

#### Test 1.1 : Récupération de tous les points d'attention
- **Mock** : `attentionPoint.findMany()` retourne points avec événement
- **Options include** : `{ event: true }`
- **Options orderBy** : `{ createdAt: 'desc' }`
- **Données attendues** :
  ```javascript
  [
    {
      id: 1,
      lat: 48.5,
      lng: 7.7,
      description: 'Test point 1',
      eventId: null
    },
    {
      id: 2,
      lat: 48.6,
      lng: 7.8,
      description: 'Test point 2',
      eventId: 1
    }
  ]
  ```
- **Assertions** :
  - Retourne `{ success: true, data: mockPoints }`
  - `findMany` appelé avec include et orderBy

### 2. attentionPoint:getByEvent (1 test)

#### Test 2.1 : Récupération des points par événement
- **Données** : `eventId: 1`
- **Mock** : `attentionPoint.findMany()` retourne points filtrés
- **Assertions** :
  - `findMany` appelé avec where: { eventId }
  - Include event présent
  - OrderBy createdAt desc

### 3. attentionPoint:create (2 tests)

#### Test 3.1 : Création réussie
- **Données** :
  ```javascript
  {
    lat: 48.5,
    lng: 7.7,
    description: 'New attention point',
    eventId: null
  }
  ```
- **Assertions** :
  - `prisma.attentionPoint.create` appelé
  - Icon par défaut = 'AlertTriangle'
  - Include event présent
  - Retourne `{ success: true, data: createdPoint }`

#### Test 3.2 : Validation - description vide
- **Données** : `{ lat: 48.5, lng: 7.7, description: '', eventId: null }`
- **Résultat attendu** : `{ success: false, error: 'Description is required' }`
- **Assertions** :
  - `create` non appelé

### 4. attentionPoint:update (1 test)

#### Test 4.1 : Mise à jour réussie
- **Données** :
  ```javascript
  {
    id: 1,
    description: 'Updated description'
  }
  ```
- **Assertions** :
  - `prisma.attentionPoint.update` appelé
  - Retourne `{ success: true, data: updatedPoint }`

### 5. attentionPoint:delete (1 test)

#### Test 5.1 : Suppression réussie
- **Données** : `pointId: 1`
- **Assertions** :
  - `prisma.attentionPoint.delete` appelé avec where: { id: 1 }
  - Retourne `{ success: true }`

## Résultats des Tests

- **Total** : 6 tests
- **Réussis** : 6
- **Échoués** : 0
- **Couverture** : 64.6%

## Dépendances

- Jest
- services/database (mocké)
- electron (ipcMain mocké)

## Notes Techniques

### Structure des Données

#### AttentionPoint
```javascript
{
  id: Int,
  lat: Float,
  lng: Float,
  description: String,
  icon: String,        // Défaut: 'AlertTriangle'
  eventId: Int?,       // Optionnel, lien vers événement
  event: Event?,       // Relation incluse
  createdAt: DateTime,
  updatedAt: DateTime
}
```

### Icônes Disponibles
- **AlertTriangle** : Icône par défaut (danger général)
- Autres icônes possibles selon configuration

### Validation
- **description** : Obligatoire, ne peut pas être vide
- **lat/lng** : Coordonnées GPS
- **eventId** : Optionnel, permet de lier un point à un événement

### Relations
- Un point d'attention peut être lié à un événement (optionnel)
- La relation event est incluse dans toutes les requêtes

### Gestion d'Erreurs
- Retourne `{ success: false, error: message }` en cas d'erreur
- Database non initialisée : erreur explicite
- Validation description : message "Description is required"

## Commandes d'Exécution

```bash
# Exécuter tous les tests attentionPoint
npm test -- attentionPointHandlers.test.js

# Exécuter en mode watch
npm test -- --watch attentionPointHandlers.test.js

# Avec couverture
npm test -- --coverage attentionPointHandlers.test.js
```