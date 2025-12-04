# Version 1 - Frigg : Gestion Temporelle des Points à Sécuriser

## 📋 Nouvelles Fonctionnalités

Cette mise à jour ajoute la gestion temporelle des équipements de sécurité, permettant une planification complète des événements.

### ✨ Fonctionnalités Implémentées

#### 1. **Indications Temporelles**

- Ajout de champs de date et heure pour chaque point :
  - **Date de pose** : Date et heure prévues d'installation de l'équipement
  - **Date de dépose** : Date et heure prévues de retrait de l'équipement
- Saisie via des champs `datetime-local` dans le panneau de détails
- Stockage en base de données SQLite via Prisma

#### 2. **Affichage Chronologique**

- Nouveau panneau **Planning chronologique** en bas de l'écran
- Deux onglets distincts :
  - 📅 **Poses** : Liste chronologique des installations prévues
  - 📅 **Déposes** : Liste chronologique des retraits prévus
- Chaque carte affiche :
  - Date et heure de l'opération
  - Type d'équipement
  - Variante/longueur sélectionnée
  - Quantité
  - Coordonnées GPS du point
- Panneau rétractable/extensible pour optimiser l'espace

#### 3. **Navigation Intégrée**

- Cliquer sur une carte du planning centre automatiquement la carte sur le point concerné
- Zoom à 16 pour une visualisation précise

## 🗄️ Modifications de la Base de Données

### Schéma Prisma

Ajout de deux champs dans le modèle `PointEquipment` :

```prisma
model PointEquipment {
  // ... champs existants ...

  // Temporal information for installation and removal
  installationDate DateTime? // Date et heure prévue de pose
  removalDate      DateTime? // Date et heure prévue de dépose

  @@index([installationDate])
  @@index([removalDate])
}
```

### Migration

Une migration Prisma a été créée et appliquée :

- Fichier : `20251204140530_add_temporal_fields_to_point_equipment`
- Ajout des colonnes `installationDate` et `removalDate` (optionnelles)
- Index créés pour optimiser les requêtes chronologiques

## 📁 Fichiers Créés/Modifiés

### Nouveaux Fichiers

- `src/components/ChronologicalPanel.js` : Composant d'affichage chronologique

### Fichiers Modifiés

#### Backend

- `prisma/schema.prisma` : Ajout des champs temporels
- `src/main/handlers/mapPointHandlers.js` :
  - Modification des handlers `addEquipment` et `updateEquipment` pour gérer les dates
  - Nouveau handler `getChronologicalLists` pour récupérer les listes triées

#### Frontend

- `src/components/PointPanel.js` :
  - Ajout des champs de saisie date/heure
  - Affichage des dates dans le mode lecture
  - Fonctions de formatage des dates
- `src/App.js` :
  - Import du composant `ChronologicalPanel`
  - Passage des dates dans `handleMarkerSave`
  - Ajout du composant au rendu avec navigation
- `src/components/StaticOfflineMap.js` :
  - Chargement des dates depuis la base de données
- `preload.js` : Exposition de `getChronologicalLists`
- `src/services/api.js` : Ajout de la méthode `mapPoint.getChronologicalLists()`

## 🎨 Design

Tous les nouveaux éléments d'interface suivent le style Tailwind existant :

- Boutons arrondis (`rounded-3xl`, `rounded-full`)
- Palette de couleurs cohérente (bleu pour poses, rouge pour déposes)
- Cartes avec ombres et effets hover
- Responsive avec grilles adaptatives
- Animations fluides (slide, transitions)

## 🚀 Utilisation

### Ajouter des Indications Temporelles

1. Cliquez sur la carte pour créer un nouveau point
2. Sélectionnez un équipement et ses paramètres
3. Renseignez les champs :
   - **Date et heure de pose** (optionnel)
   - **Date et heure de dépose** (optionnel)
4. Cliquez sur "Enregistrer"

### Consulter le Planning

1. Le panneau chronologique s'affiche automatiquement en bas de l'écran
2. Utilisez les onglets pour basculer entre "Poses" et "Déposes"
3. Cliquez sur une carte pour centrer la carte sur le point
4. Utilisez le bouton chevron pour masquer/afficher le panneau

### Modifier une Date

1. Cliquez sur un marqueur existant sur la carte
2. Cliquez sur "Modifier"
3. Changez les dates dans les champs correspondants
4. Cliquez sur "Enregistrer"

## 🔧 API

### Nouvelle Méthode IPC

```javascript
// Récupère les listes chronologiques
window.electronAPI.getChronologicalLists();
// Retourne : {
//   success: true,
//   data: {
//     installations: [...],  // Triés par installationDate
//     removals: [...]        // Triés par removalDate
//   }
// }
```

### Méthodes Mises à Jour

```javascript
// Ajouter un équipement avec dates
window.electronAPI.addEquipmentToPoint({
  pointId: 1,
  equipmentId: 2,
  lengthOptionId: 3,
  quantity: 5,
  installationDate: "2025-12-10T08:00",
  removalDate: "2025-12-10T18:00",
});

// Mettre à jour un équipement avec dates
window.electronAPI.updatePointEquipment({
  id: 1,
  quantity: 10,
  installationDate: "2025-12-11T09:00",
  removalDate: "2025-12-11T17:00",
});
```

## 📝 Notes Techniques

- Les dates sont stockées en format ISO 8601 dans SQLite
- Les champs temporels sont optionnels (nullable)
- Le tri chronologique est effectué côté backend pour les performances
- Les listes sont rafraîchies automatiquement au chargement du composant
- Format d'affichage français : `DD/MM/YYYY HH:mm`

## 🔜 Évolutions Futures Possibles

- Filtrage par plage de dates
- Export du planning au format PDF/Excel
- Vue calendrier/timeline
- Alertes pour les conflits d'horaires
- Statistiques sur la durée moyenne de pose/dépose
- Mode impression optimisé pour le planning
