# Affectation d'équipes aux équipements et véhicules

## Vue d'ensemble

Cette fonctionnalité permet d'affecter des équipes aux actions de pose et dépose d'équipements et de véhicules de sécurité. Lors du placement d'un équipement ou d'un véhicule sur la carte, l'utilisateur peut maintenant sélectionner :

- Une **équipe de pose** (installation)
- Une **équipe de dépose** (removal)

Les équipes disponibles sont uniquement celles qui sont **déjà affectées à l'événement** sélectionné.

## Modifications de la base de données

### 1. Schéma Prisma modifié

**Fichier** : `prisma/schema.prisma`

#### Modèle `EquipmentAction` étendu

Le modèle `EquipmentAction` prend désormais en charge les actions sur les **véhicules** en plus des équipements :

```prisma
model EquipmentAction {
  id                   Int      @id @default(autoincrement())
  pointEquipmentId     Int?                              // Optionnel maintenant
  pointEquipment       PointEquipment? @relation(...)
  vehiclePlacementId   Int?                              // Nouveau : support des véhicules
  vehiclePlacement     VehiclePlacement? @relation(...)  // Nouveau : relation avec véhicule
  teamId               Int
  team                 Team     @relation(...)
  actionType           ActionType                        // POSE ou DEPOSE
  scheduledDateTime    DateTime?
  completedDateTime    DateTime?
  // ...
}
```

#### Modèle `VehiclePlacement` étendu

Ajout de la relation inverse pour les actions :

```prisma
model VehiclePlacement {
  // ... champs existants ...
  actions EquipmentAction[]  // Nouveau : actions de pose/dépose
}
```

### 2. Migration

**Fichier créé** : `prisma/migrations/20260113140348_add_vehicle_actions/migration.sql`

Cette migration :

- Rend `pointEquipmentId` optionnel dans `EquipmentAction`
- Ajoute `vehiclePlacementId` optionnel dans `EquipmentAction`
- Ajoute l'index sur `vehiclePlacementId`

## Modifications du backend

### 1. Handler `equipmentActionHandlers.js`

**Fichier** : `src/main/handlers/equipmentActionHandlers.js`

#### Modifications apportées :

1. **Inclusion de `vehiclePlacement`** dans tous les requêtes :

   - `equipmentAction:getAll`
   - `equipmentAction:getByEvent`
   - `equipmentAction:getByTeam`

2. **Handler `create` mis à jour** :

   - Accepte soit `pointEquipmentId` soit `vehiclePlacementId`
   - Validation : un seul des deux doit être fourni
   - Création de l'action avec le bon ID

3. **Handler `getByEvent` mis à jour** :
   - Utilise une requête `OR` pour récupérer les actions liées aux équipements OU aux véhicules de l'événement

#### Exemple de création d'action :

```javascript
// Pour un équipement
await api.equipmentAction.create({
  pointEquipmentId: 123,
  teamId: 5,
  actionType: "POSE",
  scheduledDateTime: "2024-01-15T10:00:00",
});

// Pour un véhicule
await api.equipmentAction.create({
  vehiclePlacementId: 456,
  teamId: 5,
  actionType: "DEPOSE",
  scheduledDateTime: "2024-01-15T18:00:00",
});
```

## Modifications du frontend

### 1. PointDetailsPanel.jsx

**Fichier** : `src/renderer/components/panels/PointDetailsPanel.jsx`

#### Ajouts dans le formulaire d'édition :

**État du formulaire** :

- Ajout de `installTeamId` : ID de l'équipe de pose
- Ajout de `removeTeamId` : ID de l'équipe de dépose

**Section "Planning et affectation"** :
Nouvelle section regroupant :

1. Date et heure de pose
2. **Sélecteur d'équipe de pose** (nouveau)
3. Date et heure de dépose
4. **Sélecteur d'équipe de dépose** (nouveau)

Les dropdowns d'équipes :

- Affichent uniquement les équipes de l'événement (`selectedEvent.teams`)
- Format : "Équipe {number} - {name} ({members.length} membres)"
- Option "Aucune équipe" par défaut

**Code des dropdowns** :

```jsx
<select
  value={formData.installTeamId}
  onChange={(e) => setFormData({ ...formData, installTeamId: e.target.value })}
>
  <option value="">Aucune équipe</option>
  {(selectedEvent?.teams || []).map((team) => (
    <option key={team.id} value={team.id}>
      Équipe {team.number} - {team.name} ({team.members?.length || 0} membres)
    </option>
  ))}
</select>
```

### 2. App.jsx

**Fichier** : `src/renderer/App.jsx`

#### Fonction `handleMarkerSave` modifiée :

##### Pour les équipements :

Après création ou mise à jour d'un équipement (`addEquipment` ou `updateEquipment`), le code crée automatiquement les actions correspondantes si des équipes sont sélectionnées :

```javascript
// Create equipment actions if teams are selected
if (pointEquipmentId && (formData.installTeamId || formData.removeTeamId)) {
  // Create POSE action
  if (formData.installTeamId) {
    await api.equipmentAction.create({
      pointEquipmentId: parseInt(pointEquipmentId, 10),
      teamId: parseInt(formData.installTeamId, 10),
      actionType: "POSE",
      scheduledDateTime: formData.installationDateTime || null,
    });
  }

  // Create DEPOSE action
  if (formData.removeTeamId) {
    await api.equipmentAction.create({
      pointEquipmentId: parseInt(pointEquipmentId, 10),
      teamId: parseInt(formData.removeTeamId, 10),
      actionType: "DEPOSE",
      scheduledDateTime: formData.removalDateTime || null,
    });
  }
}
```

##### Pour les véhicules :

Même logique, mais avec `vehiclePlacementId` :

```javascript
// Create vehicle actions if teams are selected
if (vehiclePlacementId && (formData.installTeamId || formData.removeTeamId)) {
  // Create POSE action
  if (formData.installTeamId) {
    await api.equipmentAction.create({
      vehiclePlacementId: parseInt(vehiclePlacementId, 10),
      teamId: parseInt(formData.installTeamId, 10),
      actionType: "POSE",
      scheduledDateTime: formData.installationDateTime || null,
    });
  }

  // Create DEPOSE action (similaire)
  // ...
}
```

**Gestion des erreurs** :

- Les erreurs de création d'actions affichent un warning à l'utilisateur
- L'équipement/véhicule est quand même créé (actions optionnelles)

## Flux utilisateur

### 1. Placement d'un équipement

1. L'utilisateur sélectionne un événement
2. L'utilisateur clique sur la carte pour placer un équipement
3. Dans le panneau latéral :
   - Sélectionne le type d'équipement
   - Sélectionne la variante
   - Définit la quantité
   - **Définit la date/heure de pose**
   - **Sélectionne l'équipe de pose** (parmi les équipes de l'événement)
   - **Définit la date/heure de dépose**
   - **Sélectionne l'équipe de dépose** (peut être la même équipe)
4. Clique sur "Enregistrer"
5. L'équipement est créé ET les actions POSE/DEPOSE sont automatiquement créées

### 2. Placement d'un véhicule

1. L'utilisateur sélectionne un événement
2. L'utilisateur clique pour placer un véhicule (mode véhicule)
3. Dans le panneau latéral :
   - Sélectionne le type d'engin (8m, 9.35m, etc.)
   - Ajuste la rotation
   - **Définit la date/heure de pose**
   - **Sélectionne l'équipe de pose**
   - **Définit la date/heure de dépose**
   - **Sélectionne l'équipe de dépose**
4. Clique sur "Enregistrer"
5. Le véhicule est créé ET les actions POSE/DEPOSE sont automatiquement créées

## Contraintes et règles métier

1. **Équipes disponibles** : Seules les équipes affectées à l'événement peuvent être sélectionnées
2. **Optionalité** : Les équipes sont optionnelles (on peut ne sélectionner aucune équipe)
3. **Même équipe** : La même équipe peut être sélectionnée pour la pose ET la dépose
4. **Équipes différentes** : Des équipes différentes peuvent être sélectionnées pour pose et dépose
5. **Création unique** : Les actions sont créées uniquement lors de la création initiale de l'équipement/véhicule (pas lors des mises à jour)

## Points d'attention

### Actions lors de la mise à jour

**Comportement actuel** : Les actions ne sont créées que lors de la création initiale.

**Limitation** : Si l'utilisateur met à jour un équipement existant, les actions ne sont pas modifiées.

**Solution future** : Implémenter une gestion plus fine des actions lors des mises à jour :

- Comparer les équipes actuelles avec les nouvelles
- Mettre à jour les actions existantes
- Créer/supprimer les actions selon les changements

### Affichage des équipes en mode lecture

**Limitation actuelle** : Dans le panneau de détails (mode non-édition), les équipes affectées ne sont pas affichées.

**Solution future** :

- Charger les actions liées à l'équipement/véhicule
- Afficher les équipes de pose et dépose dans les InfoRow
- Format suggéré : "Équipe 3 - Sécurité Nord (4 membres)"

## Tests suggérés

### Test 1 : Création d'équipement avec équipes

1. Créer un événement
2. Créer 2 équipes et les affecter à l'événement
3. Placer un équipement en sélectionnant :
   - Équipe 1 pour la pose
   - Équipe 2 pour la dépose
4. Vérifier dans la base de données que 2 actions sont créées

### Test 2 : Création de véhicule avec équipes

1. Placer un véhicule
2. Sélectionner la même équipe pour pose et dépose
3. Vérifier que 2 actions distinctes sont créées (POSE et DEPOSE)

### Test 3 : Équipes non disponibles

1. Créer un événement A avec équipe X
2. Créer un événement B avec équipe Y
3. Sélectionner événement A
4. Vérifier que seule l'équipe X est disponible dans les dropdowns

### Test 4 : Sans équipe

1. Placer un équipement sans sélectionner d'équipe
2. Vérifier que l'équipement est créé sans erreur
3. Vérifier qu'aucune action n'est créée

## Fichiers modifiés

### Base de données

- `prisma/schema.prisma` : Schéma étendu
- `prisma/migrations/20260113140348_add_vehicle_actions/migration.sql` : Migration

### Backend

- `src/main/handlers/equipmentActionHandlers.js` : Support véhicules

### Frontend

- `src/renderer/components/panels/PointDetailsPanel.jsx` : Formulaire avec sélecteurs d'équipes
- `src/renderer/App.jsx` : Création automatique des actions

### Documentation

- `docs/TEAM_EQUIPMENT_VEHICLE_ACTIONS.md` : Ce fichier
