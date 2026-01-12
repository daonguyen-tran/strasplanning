# Points d'Attention

## Description

Les points d'attention permettent de marquer des zones spécifiques sur la carte nécessitant une attention particulière. Ces points sont indépendants des équipements et n'ont pas de notion temporelle (pas de dates d'installation/retrait).

## Fonctionnalités

### Ajouter un Point d'Attention

1. Faites un **clic droit** sur la carte à l'emplacement souhaité
2. Dans le menu contextuel, sélectionnez **"Ajouter un point d'attention"** (⚠️)
3. Dans le formulaire qui s'affiche :
   - Saisissez une **description** (obligatoire)
   - Les coordonnées GPS sont automatiquement renseignées
4. Cliquez sur **"Enregistrer"**

### Visualiser les Points d'Attention

- Les points d'attention apparaissent sur la carte avec un symbole ⚠️
- Cliquez sur un point pour voir ses détails dans une popup :
  - Description du point
  - Date de création
  - Événement associé (si applicable)

### Supprimer un Point d'Attention

1. Cliquez sur le point d'attention (⚠️) pour ouvrir la popup
2. Cliquez sur le bouton **"Supprimer"**
3. Confirmez la suppression

## Liaison avec les Événements

- Si un événement est sélectionné lors de la création d'un point d'attention, celui-ci sera automatiquement associé à l'événement
- Les points d'attention peuvent être filtrés par événement
- La suppression d'un événement n'entraîne pas la suppression des points d'attention associés (ils deviennent orphelins)

## Différences avec les Équipements

| Caractéristique            | Points d'Attention | Équipements |
| -------------------------- | ------------------ | ----------- |
| Symbole                    | ⚠️                 | 📏          |
| Description                | Obligatoire        | Facultative |
| Type d'équipement          | N/A                | Obligatoire |
| Quantité                   | N/A                | Obligatoire |
| Dates installation/retrait | Non                | Oui         |
| Géométrie (polyline)       | Non                | Oui         |
| Longueur mesurée           | Non                | Oui         |

## API Backend

### Handlers IPC

- `attentionPoint:getAll` - Récupère tous les points d'attention
- `attentionPoint:getByEvent` - Récupère les points d'attention d'un événement
- `attentionPoint:getById` - Récupère un point d'attention par son ID
- `attentionPoint:create` - Crée un nouveau point d'attention
- `attentionPoint:update` - Met à jour un point d'attention
- `attentionPoint:delete` - Supprime un point d'attention

### Modèle de Données (Prisma)

```prisma
model AttentionPoint {
  id          Int      @id @default(autoincrement())
  lat         Float
  lng         Float
  description String
  eventId     Int?
  event       Event?   @relation(fields: [eventId], references: [id], onDelete: SetNull)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@index([eventId])
}
```

## Interface Utilisateur

### Composant Modal

Le composant `AttentionPointModal` gère la création et l'édition des points d'attention :

- Formulaire avec champ de description (textarea)
- Affichage des coordonnées GPS
- Validation du formulaire (description obligatoire)
- Gestion des états de chargement

### Affichage sur la Carte

Les points d'attention sont affichés sous forme de marqueurs Leaflet avec :

- Icône personnalisée (⚠️)
- Popup interactive avec détails
- Bouton de suppression intégré

## Tests

Des tests unitaires sont disponibles dans `tests/attentionPointHandlers.test.js` pour valider :

- La récupération de tous les points d'attention
- La récupération des points par événement
- La création d'un nouveau point
- La mise à jour d'un point existant
- La suppression d'un point
- La validation des données (description obligatoire)

## Migration Base de Données

La migration `20260112000000_add_attention_points` crée la table `AttentionPoint` avec :

- Clé primaire auto-incrémentée
- Coordonnées GPS (lat/lng)
- Description (texte obligatoire)
- Lien optionnel vers un événement
- Timestamps de création et mise à jour
- Index sur eventId pour optimiser les requêtes

## Utilisation

1. **Préparation lors d'un événement** : Marquez les points nécessitant une attention particulière (obstacles temporaires, zones de vigilance, etc.)
2. **Communication avec l'équipe** : Les descriptions permettent de transmettre des informations importantes
3. **Suivi post-événement** : Gardez une trace des points d'attention pour les événements futurs

## Améliorations Futures Possibles

- Catégories de points d'attention (sécurité, logistique, etc.)
- Photos associées
- Priorités (basse, moyenne, haute)
- Notifications pour les équipes
- Export des points d'attention
- Historique des modifications
