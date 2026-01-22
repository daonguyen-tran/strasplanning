# Fiche de Tests - personHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/personHandlers.js`
- **Fichier de test** : `tests/personHandlers.test.js`
- **Nombre de tests** : 21

## Description du Module

Le handler `personHandlers` gère les personnes (contacts, responsables, intervenants) qui peuvent être assignées à des équipes. Il permet de créer, lire, mettre à jour et supprimer des personnes, avec validation des champs et nettoyage automatique des espaces.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `person:getAll` | handle | Liste toutes les personnes avec leurs équipes |
| `person:getById` | handle | Récupère une personne par ID avec ses équipes |
| `person:create` | handle | Crée une nouvelle personne (avec trim) |
| `person:update` | handle | Met à jour une personne |
| `person:delete` | handle | Supprime une personne et ses associations équipe |

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('electron')
jest.mock('../src/main/services/database', () => ({
  getPrismaClient: jest.fn(),
}))
```

- **getPrismaClient** : Mock du service database retournant un client Prisma mocké
- **ipcMain** : Mock d'Electron pour capturer les handlers enregistrés
- **mockPrisma** : Objet avec person.findMany/findUnique/create/update/delete et teamMember.deleteMany

### Structure des Tests

```
personHandlers (21 tests)
├── Handler Registration (1 test)
├── person:getAll (3 tests)
├── person:create (7 tests)
├── person:update (4 tests)
├── person:delete (3 tests)
└── person:getById (3 tests)
```

## Cas de Tests Détaillés

### 1. person:getAll (3 tests)

#### Test 1.1 : Liste complète des personnes
- **Mock** : `person.findMany()` retourne personnes avec teams
- **Options** :
  ```javascript
  {
    include: { teams: { include: { team: true } } },
    orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }]
  }
  ```
- **Données attendues** :
  ```javascript
  {
    success: true,
    data: [{
      id: 1,
      firstName: 'John',
      lastName: 'Doe',
      email: 'john@test.com',
      phone: '123456',
      teams: [{ id: 1, number: '1', name: 'Team Alpha' }]
    }]
  }
  ```
- **Assertions** : Teams transformées (extraction de team depuis teams[].team)

#### Test 1.2 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 1.3 : Erreur de requête
- **Mock** : `person.findMany()` rejette avec erreur
- **Résultat attendu** : `{ success: false, error: 'Query failed' }`

### 2. person:getById (3 tests)

#### Test 2.1 : Récupération par ID réussie
- **Paramètre** : `id = 1`
- **Mock** : `person.findUnique()` retourne la personne avec teams
- **Assertions** :
  ```javascript
  prisma.person.findUnique({
    where: { id: 1 },
    include: { teams: { include: { team: true } } }
  })
  ```
- **Résultat** : `{ success: true, data: { ...person, teams: [...] } }`

#### Test 2.2 : Personne non trouvée
- **Mock** : `person.findUnique()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Personne non trouvée' }`

#### Test 2.3 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

### 3. person:create (7 tests)

#### Test 3.1 : Création réussie
- **Données** :
  ```javascript
  {
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@test.com',
    phone: '123456789'
  }
  ```
- **Assertions** : `{ success: true, data: { id: 1, ...personData } }`

#### Test 3.2 : Trim des espaces blancs
- **Données** : `{ firstName: '  John  ', lastName: '  Doe  ', email: '  john@test.com  ', phone: '  123  ' }`
- **Assertions** : Données nettoyées avant insertion (John, Doe, john@test.com, 123)

#### Test 3.3 : Validation - firstName manquant
- **Résultat attendu** : `{ success: false, error: 'Le prénom et le nom sont obligatoires' }`

#### Test 3.4 : Validation - lastName manquant
- **Résultat attendu** : `{ success: false, error: 'Le prénom et le nom sont obligatoires' }`

#### Test 3.5 : Email et phone null acceptés
- **Données** : `{ firstName: 'John', lastName: 'Doe', email: null, phone: null }`
- **Résultat attendu** : `{ success: true, ... }`

#### Test 3.6 : Email en double (P2002)
- **Mock** : `person.create()` rejette avec `error.code = 'P2002'`
- **Résultat attendu** : `{ success: false, error: 'Cet email est déjà utilisé' }`

#### Test 3.7 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

### 4. person:update (4 tests)

#### Test 4.1 : Mise à jour réussie
- **Paramètres** : `(event, id=1, { firstName: 'Jane', lastName: 'Smith', email: 'jane@test.com', phone: '987654321' })`
- **Assertions** :
  ```javascript
  prisma.person.update({
    where: { id: 1 },
    data: { firstName: 'Jane', lastName: 'Smith', email: 'jane@test.com', phone: '987654321' }
  })
  ```
- **Résultat** : `{ success: true, data: updatedPerson }`

#### Test 4.2 : Validation - firstName manquant
- **Résultat attendu** : `{ success: false, error: 'Le prénom et le nom sont obligatoires' }`

#### Test 4.3 : Email en double sur update (P2002)
- **Mock** : `person.update()` rejette avec `error.code = 'P2002'`
- **Résultat attendu** : `{ success: false, error: 'Cet email est déjà utilisé' }`

#### Test 4.4 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

### 5. person:delete (3 tests)

#### Test 5.1 : Suppression réussie
- **Paramètre** : `id = 1`
- **Assertions** :
  ```javascript
  // D'abord supprime les associations teamMember
  prisma.teamMember.deleteMany({ where: { personId: 1 } })
  // Puis supprime la personne
  prisma.person.delete({ where: { id: 1 } })
  ```
- **Résultat** : `{ success: true }`

#### Test 5.2 : Erreur de suppression
- **Mock** : `person.delete()` rejette avec erreur
- **Résultat attendu** : `{ success: false, error: 'Delete failed' }`

#### Test 5.3 : Base de données non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

## Résultats des Tests

- **Total** : 21 tests
- **Réussis** : 21
- **Échoués** : 0
- **Couverture** : 93.7%

## Dépendances

- Jest
- `../src/main/services/database` (getPrismaClient mocké)
- electron (ipcMain.handle mocké)

## Notes Techniques

### Validation
- **Champs obligatoires** : firstName, lastName
- **Champs optionnels** : email, phone (peuvent être `null`)
- **Unicité** : Email doit être unique (erreur P2002 si doublon)
- **Trim automatique** : Tous les champs sont nettoyés des espaces avant/après

### Messages d'erreur (français)
- `'Le prénom et le nom sont obligatoires'` - firstName ou lastName manquant
- `'Cet email est déjà utilisé'` - Email en doublon (P2002)
- `'Personne non trouvée'` - getById avec ID inexistant
- `'Database not initialized'` - getPrismaClient retourne null

### Relations
- Une personne peut être membre de plusieurs équipes (via teamMember)
- À la suppression, les associations teamMember sont supprimées d'abord
- Structure teams transformée : `teams[].team` → `teams[]` (aplatissement)

### Format de réponse
Toutes les méthodes retournent un objet standardisé :
```javascript
{ success: true, data: ... }  // Succès
{ success: false, error: '...' }  // Erreur
```

## Commandes d'Exécution

```bash
# Exécuter tous les tests person
npm test -- personHandlers.test.js

# Exécuter en mode watch
npm test -- --watch personHandlers.test.js

# Avec couverture
npm test -- --coverage personHandlers.test.js
```
