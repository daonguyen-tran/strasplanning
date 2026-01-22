# Fonctionnalité Parcours

## Description

Les parcours permettent de définir des itinéraires pour des événements (marathons, courses, etc.) avec des propriétés spécifiques pour calculer le passage des participants.

## Modèle de données

Un parcours (`Course`) contient :

- **name** : Nom du parcours (ex: "Marathon 42km", "10km")
- **color** : Couleur d'affichage sur la carte (par défaut #3B82F6)
- **startTime** : Heure de départ du premier participant
- **minSpeed** : Vitesse minimale des participants (km/h)
- **maxSpeed** : Vitesse maximale des participants (km/h)
- **geoJsonData** : Géométrie du parcours (LineString GeoJSON)
- **eventId** : Lien optionnel vers un événement

### Calcul du passage

Avec `startTime`, `minSpeed` et `maxSpeed`, on peut calculer l'heure à partir de laquelle le dernier participant est passé à un endroit donné sur le parcours :

```javascript
// Distance du début du parcours jusqu'au point (en km)
const distanceFromStart = calculateDistance(startPoint, targetPoint);

// Temps minimal (participant le plus rapide)
const minTime = distanceFromStart / maxSpeed; // heures

// Temps maximal (participant le plus lent)
const maxTime = distanceFromStart / minSpeed; // heures

// Heure de passage du dernier participant
const lastPassageTime = new Date(startTime.getTime() + maxTime * 3600000);
```

## Modifications apportées

### 1. Schéma Prisma (`prisma/schema.prisma`)

Ajout du modèle `Course` :
```prisma
model Course {
  id          Int      @id @default(autoincrement())
  name        String
  color       String   @default("#3B82F6")
  startTime   DateTime
  minSpeed    Float    // Speed in km/h
  maxSpeed    Float    // Speed in km/h
  geoJsonData String   // LineString geometry for the course path
  eventId     Int?
  event       Event?   @relation(fields: [eventId], references: [id], onDelete: SetNull)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([eventId])
}
```

Ajout de la relation dans le modèle `Event` :
```prisma
courses    Course[]
```

### 2. Handlers Backend

Fichier : `src/main/handlers/courseHandlers.js`
- `course:getAll` - Récupère tous les parcours
- `course:getByEvent` - Récupère les parcours d'un événement
- `course:getById` - Récupère un parcours par ID
- `course:create` - Crée un nouveau parcours
- `course:update` - Met à jour un parcours
- `course:delete` - Supprime un parcours

Enregistrement des handlers dans `src/main/handlers/index.js`

### 3. API Preload (`preload.js`)

Ajout de l'API `course` exposée au renderer :
```javascript
course: {
  getAll: () => ipcRenderer.invoke("course:getAll"),
  getByEvent: (eventId) => ipcRenderer.invoke("course:getByEvent", eventId),
  getById: (id) => ipcRenderer.invoke("course:getById", id),
  create: (data) => ipcRenderer.invoke("course:create", data),
  update: (id, data) => ipcRenderer.invoke("course:update", id, data),
  delete: (id) => ipcRenderer.invoke("course:delete", id),
}
```

### 4. Interface EventSidebar

Fichier : `src/renderer/components/panels/EventSidebar.jsx`

Ajouts :
- Import de l'icône `Route` de lucide-react
- État `eventCourses` pour stocker les parcours
- Fonction `loadEventCourses()` pour charger les parcours
- Section "Parcours" dans l'interface avec :
  - Affichage du nombre de parcours
  - Liste des parcours avec nom, couleur, heure de départ et vitesses
  - Section extensible/réductible

## Prochaines étapes recommandées

1. **Modal de création/édition de parcours** : Créer un modal similaire à `ZoneModal` pour dessiner et configurer les parcours sur la carte

2. **Visualisation sur la carte** : Afficher les parcours comme des LineStrings colorées sur la carte avec les informations de passage

3. **Calcul temps réel** : Intégrer un calculateur qui affiche l'heure de passage estimée à un point donné du parcours

4. **Gestion des points d'intérêt** : Permettre de placer des équipements ou des points d'attention le long d'un parcours

## Migration de la base de données

La migration `20260115101620_add_courses` a déjà créé la table Course.

Pour régénérer le client Prisma (après fermeture de l'application) :
```bash
npx prisma generate
```

## Séparation Zones vs Parcours

Les **zones** (`EventGeometry`) sont des polygones ou géométries générales liées à un événement.

Les **parcours** (`Course`) sont une entité séparée avec des propriétés spécifiques (vitesse, heure) et sont affichés dans leur propre section dans le sidebar.

Ils utilisent des tables différentes et n'interfèrent pas entre eux.
