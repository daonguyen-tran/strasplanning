# Fiche de Tests - authHandlers

## Informations Générales

- **Module testé** : `src/main/handlers/authHandlers.js`
- **Fichier de test** : `tests/authHandlers.test.js`
- **Nombre de tests** : 20

## Description du Module

Le handler `authHandlers` gère l'authentification des utilisateurs dans l'application Electron. Il utilise bcrypt pour le hashage des mots de passe et Prisma pour interagir avec la base de données.

### Canaux IPC

| Canal IPC | Type | Description |
|-----------|------|-------------|
| `auth:checkAdminExists` | handle | Vérifie si un compte admin existe |
| `auth:createAdmin` | handle | Crée un nouveau compte admin |
| `auth:login` | handle | Authentifie un utilisateur |
| `auth:logout` | handle | Déconnecte un utilisateur |

## Architecture des Tests

### Mocks Utilisés

```javascript
jest.mock('electron')
jest.mock('../src/main/services/database')
jest.mock('bcryptjs')
```

- **electron** : Mock d'ipcMain (handle, on)
- **database** : Mock de `getPrismaClient()` pour contrôler l'instance Prisma
- **bcryptjs** : Mock du hashage et de la comparaison de mots de passe

### Structure des Tests

```
authHandlers (20 tests)
├── Handler Registration (4 tests)
├── auth:checkAdminExists (4 tests)
├── auth:createAdmin (4 tests)
├── auth:login (6 tests)
└── auth:logout (2 tests)
```

## Cas de Tests Détaillés

### 1. Handler Registration (4 tests)

#### Test 1.1 : Enregistrement de auth:checkAdminExists
- **Objectif** : Vérifier que le handler est enregistré sur ipcMain
- **Assertions** : 
  - `ipcMain.handle` appelé avec `'auth:checkAdminExists'`
  - Fonction handler fournie

#### Test 1.2-1.4 : Enregistrement des autres handlers
- Même principe pour `auth:createAdmin`, `auth:login`, `auth:logout`

### 2. auth:checkAdminExists (4 tests)

#### Test 2.1 : Admin existe
- **Scénario** : Un admin existe dans la base
- **Mock Prisma** : `user.count()` retourne 1
- **Résultat attendu** : `{ success: true, exists: true }`
- **Assertions** :
  - `prisma.user.count` appelé avec `{ where: { role: 'ADMIN' } }`

#### Test 2.2 : Aucun admin
- **Scénario** : Aucun admin dans la base
- **Mock Prisma** : `user.count()` retourne 0
- **Résultat attendu** : `{ success: true, exists: false }`

#### Test 2.3 : Base de données non initialisée
- **Scénario** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 2.4 : Erreur de base de données
- **Scénario** : La requête échoue
- **Mock Prisma** : `user.count()` rejette avec erreur
- **Résultat attendu** : `{ success: false, error: 'DB Error' }`

### 3. auth:createAdmin (4 tests)

#### Test 3.1 : Création réussie
- **Données** : `{ username: 'admin', password: 'password123' }`
- **Mock bcrypt** : `hash()` retourne `'hashed_password'`
- **Mock Prisma** : `user.findFirst()` retourne `null`, `user.create()` retourne l'utilisateur créé
- **Assertions** :
  - `bcrypt.hash` appelé avec password et 10 rounds
  - `prisma.user.create` appelé avec `{ username, password: hashed, role: 'ADMIN' }`
  - Retourne `{ success: true, user: { id, username, role } }` sans password

#### Test 3.2 : Admin existe déjà
- **Scénario** : Un admin existe déjà dans la base
- **Mock Prisma** : `user.findFirst()` retourne un utilisateur existant
- **Résultat attendu** : `{ success: false, error: 'Admin already exists' }`
- **Assertions** : `bcrypt.hash` et `user.create` non appelés

#### Test 3.3 : Base de données non initialisée
- **Scénario** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 3.4 : Erreur lors de la création
- **Mock Prisma** : `user.create()` rejette avec erreur
- **Résultat attendu** : `{ success: false, error: 'Creation failed' }`

### 4. auth:login (6 tests)

#### Test 4.1 : Login réussi
- **Données** : `{ username: 'testuser', password: 'password123' }`
- **Mock Prisma** : `user.findUnique()` retourne l'utilisateur avec password hashé
- **Mock bcrypt** : `compare()` retourne `true`
- **Résultat attendu** : `{ success: true, user: { id, username, role } }`
- **Assertions** :
  - `prisma.user.findUnique` appelé avec `{ where: { username } }`
  - `bcrypt.compare` appelé avec password et hash stocké

#### Test 4.2 : Skip auth en mode développement
- **Scénario** : `process.env.SKIP_AUTH = 'true'`
- **Données** : `{ username: 'skip', password: 'skip' }`
- **Résultat attendu** : `{ success: true, user: { id: 0, username: 'dev', role: 'ADMIN' } }`
- **Assertions** : `user.findUnique` non appelé

#### Test 4.3 : Utilisateur inexistant
- **Mock Prisma** : `user.findUnique()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Invalid credentials' }`
- **Assertions** : `bcrypt.compare` non appelé

#### Test 4.4 : Password invalide
- **Mock bcrypt** : `compare()` retourne `false`
- **Résultat attendu** : `{ success: false, error: 'Invalid credentials' }`

#### Test 4.5 : Base de données non initialisée
- **Scénario** : `getPrismaClient()` retourne `null`
- **Résultat attendu** : `{ success: false, error: 'Database not initialized' }`

#### Test 4.6 : Erreur de base de données
- **Mock Prisma** : `user.findUnique()` rejette avec erreur
- **Résultat attendu** : `{ success: false, error: 'DB Error' }`

### 5. auth:logout (2 tests)

#### Test 5.1 : Logout réussi
- **Résultat attendu** : `{ success: true }`

#### Test 5.2 : Gestion des erreurs de logout
- **Scénario** : Test de résilience aux erreurs
- **Résultat attendu** : `{ success: true }` même en cas d'erreur interne

## Résultats des Tests

- **Total** : 20 tests
- **Réussis** : 20
- **Échoués** : 0
- **Couverture** : 95.8%

## Dépendances

- Jest
- @prisma/client (mocké)
- bcrypt (mocké)
- electron (ipcMain mocké)

## Notes Techniques

### Sécurité
- Les mots de passe sont hashés avec bcrypt (salt rounds = 10)
- Les mots de passe ne sont jamais retournés dans les réponses
- Messages d'erreur génériques pour éviter l'énumération d'utilisateurs

### Isolation des Tests
- Chaque test utilise `beforeEach` pour réinitialiser les mocks
- `afterEach` nettoie les appels de mocks
- Aucune dépendance entre les tests

### Points d'Attention
- Le mode `skip-auth` ne doit être utilisé qu'en développement
- Les erreurs sont loggées mais les messages retournés sont génériques
- La validation des credentials se fait côté serveur uniquement

## Commandes d'Exécution

```bash
# Exécuter tous les tests auth
npm test -- authHandlers.test.js

# Exécuter en mode watch
npm test -- --watch authHandlers.test.js

# Avec couverture
npm test -- --coverage authHandlers.test.js
```
