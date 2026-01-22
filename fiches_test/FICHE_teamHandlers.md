# Fiche de Tests - teamHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/teamHandlers.js`
- **Fichier de test** : `tests/teamHandlers.test.js`
- **Nombre de tests** : 23

## Description du Module

Le handler `teamHandlers` gère la gestion des équipes de l'organisation. Il permet de créer, lire, mettre à jour et supprimer des équipes, ainsi que d'ajouter ou retirer des membres.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `team:getAll` | handle | Récupère toutes les équipes |
| `team:create` | handle | Crée une nouvelle équipe |
| `team:update` | handle | Met à jour une équipe existante |
| `team:delete` | handle | Supprime une équipe |
| `team:addMember` | handle | Ajoute un membre à une équipe |
| `team:removeMember` | handle | Retire un membre d'une équipe |

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('@prisma/client')
jest.mock('../src/main/services/database')
jest.mock('electron')
```

- **database service** : Mock de getPrismaClient()
- **PrismaClient** : Mock avec relations (members, person)

### Structure des Tests

```
teamHandlers (23 tests)
├── Handler Registration (2 tests)
├── team:getAll (3 tests)
├── team:create (6 tests)
├── team:update (4 tests)
├── team:delete (3 tests)
├── team:addMember (2 tests)
└── team:removeMember (3 tests)
```

## Cas de Tests Détaillés

### 0. Handler Registration (2 tests)

#### Test 0.1 : Enregistrement de tous les handlers
- **Vérifie** : Tous les canaux IPC sont enregistrés
- **Canaux** : `team:getAll`, `team:create`, `team:update`, `team:delete`, `team:addMember`, `team:removeMember`
- **Assertions** : `ipcMain.handle` appelé pour chaque handler

#### Test 0.2 : Log de confirmation
- **Vérifie** : Message "Team handlers registered" logué
- **Assertions** : `console.log` appelé avec le message

### 1. team:getAll (3 tests)

#### Test 1.1 : Récupération de toutes les équipes
- **Mock** : `team.findMany()` retourne équipes avec membres
- **Options include** :
  ```javascript
  {
    include: {
      members: {
        include: { person: true }
      },
      events: true
    },
    orderBy: { number: 'asc' }
  }
  ```
- **Transformation** : Membres aplatis (person data uniquement)
- **Assertions** :
  - Retourne tableau d'équipes
  - Membres transformés correctement

#### Test 1.2 : Database non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 1.3 : Erreur requête
- **Mock** : `team.findMany()` lance une erreur
- **Résultat attendu** : Exception propagée

### 2. team:create (6 tests)

#### Test 2.1 : Création réussie
- **Données** :
  ```javascript
  {
    number: '1',
    name: 'Team Alpha',
    memberIds: [1, 2]
  }
  ```
- **Actions** :
  1. Vérifier que le numéro n'existe pas
  2. Créer l'équipe
  3. Ajouter les membres via TeamMember
  4. Récupérer l'équipe avec membres
- **Mock important** : `findUnique` appelé 2 fois (une fois pour vérifier, une fois pour récupérer)
- **Utilisation** : `mockResolvedValueOnce(null)` puis `mockResolvedValueOnce(teamWithMembers)`
- **Assertions** :
  - `team.create` appelé avec number et name
  - `teamMember.create` appelé 2 fois
  - Retourne équipe avec membres

#### Test 2.2 : Création sans membres
- **Données** : `memberIds: []`
- **Assertions** :
  - Création réussie
  - `teamMember.create` non appelé

#### Test 2.3 : Validation - numéro manquant
- **Données** : Sans `number`
- **Résultat attendu** : Erreur "Le numéro et le nom sont obligatoires"

#### Test 2.4 : Validation - nom manquant
- **Données** : Sans `name`
- **Résultat attendu** : Erreur "Le numéro et le nom sont obligatoires"

#### Test 2.5 : Numéro d'équipe déjà existant
- **Mock** : `team.findUnique()` retourne une équipe existante
- **Résultat attendu** : Erreur "Ce numéro d'équipe existe déjà"

#### Test 2.6 : Database non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : Erreur

### 3. team:update (4 tests)

#### Test 3.1 : Mise à jour réussie avec membres
- **Données** : `id: 1, { number: '2', name: 'Updated Team', memberIds: [3, 4] }`
- **Actions** :
  1. Vérifier que le nouveau numéro n'existe pas
  2. Mettre à jour l'équipe
  3. Supprimer les anciens membres (deleteMany)
  4. Ajouter les nouveaux membres
  5. Récupérer l'équipe avec membres
- **Assertions** :
  - `teamMember.deleteMany` appelé avec where: { teamId: 1 }
  - `teamMember.create` appelé 2 fois
  - Retourne équipe mise à jour avec membres

#### Test 3.2 : Mise à jour sans changement de membres
- **Données** : `id: 1, { name: 'New Name' }`
- **Assertions** :
  - `teamMember.deleteMany` non appelé
  - Retourne équipe mise à jour

#### Test 3.3 : Numéro d'équipe déjà existant
- **Mock** : `team.findUnique()` retourne une équipe existante
- **Résultat attendu** : `{ success: false, error: "Ce numéro d'équipe existe déjà" }`

#### Test 3.4 : Database non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

### 4. team:delete (3 tests)

#### Test 4.1 : Suppression réussie
- **Données** : `id: 1`
- **Assertions** :
  - `team.delete` appelé avec where: { id: 1 }
  - Retourne `{ success: true }`

#### Test 4.2 : Erreur de suppression
- **Mock** : `team.delete()` rejette avec erreur "Delete failed"
- **Résultat attendu** : `{ success: false, error: 'Delete failed' }`

#### Test 4.3 : Database non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : Erreur

### 5. team:addMember (2 tests)

#### Test 5.1 : Ajout réussi
- **Données** : `{ teamId: 1, personId: 1 }`
- **Actions** :
  1. Créer relation TeamMember
- **Assertions** :
  - `teamMember.create` appelé avec teamId et personId

#### Test 5.2 : Database non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : Erreur

### 6. team:removeMember (3 tests)

#### Test 6.1 : Retrait réussi
- **Données** : `teamId: 1, personId: 3`
- **Actions** :
  1. Supprimer relation TeamMember
  2. Récupérer équipe mise à jour
- **Assertions** :
  - `teamMember.delete` appelé avec where: { teamId_personId: { teamId: 1, personId: 3 } }
  - Retourne `{ success: true, data: team }`

#### Test 6.2 : Erreur de suppression
- **Mock** : `teamMember.delete()` rejette avec erreur "Delete failed"
- **Résultat attendu** : `{ success: false, error: 'Delete failed' }`

#### Test 6.3 : Database non initialisée
- **Mock** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

## Résultats des Tests

- **Total** : 23 tests
- **Réussis** : 23
- **Échoués** : 0
- **Couverture** : 92%

## Dépendances

- Jest
- @prisma/client (mocké via service database)
- services/database (mocké)
- electron (ipcMain mocké)

## Notes Techniques

### Relations
- **TeamMember** : Table de jointure many-to-many
- Structure : `{ teamId, personId, person: { ... } }`
- **Transformation** : Membres aplatis pour frontend (person data uniquement)

### Validation
- Numéro d'équipe unique (String)
- Nom obligatoire (trim appliqué)
- Database initialization vérifiée sur chaque opération

### Gestion des Membres
- Ajout : Création d'enregistrement TeamMember
- Retrait : Suppression d'enregistrement TeamMember
- Création équipe : Loop pour compatibilité SQLite (createMany non supporté)

### Points Clés pour les Tests
- **Mock findUnique** : Utiliser `mockResolvedValueOnce` car appelé plusieurs fois
- **Database service** : Toujours mocker `getPrismaClient()` pour retourner le mock Prisma
- **Console.log** : Mocké pour éviter pollution output

## Commandes d'Exécution

```bash
# Exécuter tous les tests team
npm test -- teamHandlers.test.js

# Exécuter en mode watch
npm test -- --watch teamHandlers.test.js

# Avec couverture
npm test -- --coverage teamHandlers.test.js
```
