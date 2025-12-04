/**
 * Utility module that builds DOM content for marker popups (form + summary).
 * Exports:
 *  - createFormForMarker(m, map, equipmentOptions, onSave, onCancel, api)
 *  - createSummaryForMarker(m, equipmentOptions, onEdit, onDelete)
 *
 * These functions return DOM elements ready to be passed to Leaflet's bindPopup.
 * equipmentOptions format: [{ value: id, label: name, lengths: [{id, lengthMeters, label}], hasOccultation }, ...]
 */

export function createFormForMarker(m, map, equipmentOptions, onSave, onCancel, api) {
  const container = document.createElement("div");
  container.style.minWidth = "240px";

  const data = m.customData || {
    equipmentId: null,
    lengthOptionId: null,
    quantity: 1,
  };

  container.innerHTML = `
    <div>
      <label style="font-weight:600">Équipement</label><br/>
      <select id="equip-select" style="width:100%; margin-bottom:6px;"></select>

      <label style="font-weight:600">Longueur / Variante</label><br/>
      <div id="length-group" style="margin-bottom:6px;"></div>

      <label style="font-weight:600">Quantité</label><br/>
      <input id="qty-input" type="number" min="1" value="${data.quantity || 1}" style="width:100%; margin-bottom:8px;">

      <div style="display:flex; gap:6px; justify-content:flex-end;">
        <button id="save-btn" style="padding:4px 8px;">Enregistrer</button>
        <button id="cancel-btn" style="padding:4px 8px;">Annuler</button>
      </div>
    </div>
  `;

  const select = container.querySelector("#equip-select");
  const lengthGroup = container.querySelector("#length-group");
  const qtyInput = container.querySelector("#qty-input");
  const saveBtn = container.querySelector("#save-btn");
  const cancelBtn = container.querySelector("#cancel-btn");

  // Populate equipment select
  if (!equipmentOptions || equipmentOptions.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.text = "Aucun équipement disponible";
    opt.disabled = true;
    select.appendChild(opt);
  } else {
    equipmentOptions.forEach((opt) => {
      const o = document.createElement("option");
      o.value = opt.value;
      o.text = opt.label;
      if (data.equipmentId && String(data.equipmentId) === String(opt.value)) {
        o.selected = true;
      }
      select.appendChild(o);
    });
  }

  // Function to render length options for selected equipment
  function renderLengthOptions(equipmentId) {
    lengthGroup.innerHTML = "";
    
    if (!equipmentId) {
      lengthGroup.innerHTML = `<div style="color:#666; font-size:0.9em;">Sélectionnez un équipement</div>`;
      return;
    }

    const equipment = equipmentOptions.find((e) => String(e.value) === String(equipmentId));
    if (!equipment) return;

    const lengths = equipment.lengths || [];
    if (lengths.length === 0) {
      lengthGroup.innerHTML = `<div style="color:#666; font-size:0.9em;">Aucune variante</div>`;
      return;
    }

    // Create radio buttons for each length option
    lengths.forEach((len, idx) => {
      const id = `len-${equipmentId}-${len.id}`;
      const wrapper = document.createElement("label");
      wrapper.style.display = "block";
      wrapper.style.marginBottom = "4px";

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `length-${equipmentId}`;
      radio.value = String(len.id);
      
      // Check if this length was previously selected
      if (data.lengthOptionId && String(data.lengthOptionId) === String(len.id)) {
        radio.checked = true;
      } else if (idx === 0 && !data.lengthOptionId) {
        // Default to first option if none selected
        radio.checked = true;
      }

      wrapper.appendChild(radio);
      wrapper.appendChild(document.createTextNode(` ${len.label || (len.lengthMeters + " m")}`));
      lengthGroup.appendChild(wrapper);
    });
  }

  // Initial render
  if (select.value) {
    renderLengthOptions(select.value);
  }

  // Update length options when equipment changes
  select.addEventListener("change", () => {
    renderLengthOptions(select.value);
  });

  const updateFromForm = () => {
    const equipId = select.value;
    const checkedRadio = lengthGroup.querySelector('input[type="radio"]:checked');
    const lengthId = checkedRadio ? checkedRadio.value : null;
    const qty = Math.max(1, parseInt(qtyInput.value || "1", 10));

    m.customData = {
      ...m.customData,
      equipmentId: equipId ? Number(equipId) : null,
      lengthOptionId: lengthId ? Number(lengthId) : null,
      quantity: qty,
      coords: m.getLatLng ? { lat: m.getLatLng().lat, lng: m.getLatLng().lng } : m.customData?.coords,
    };
  };

  saveBtn.addEventListener("click", async (evt) => {
    evt.preventDefault();
    updateFromForm();
    
    // Sauvegarder dans la BDD
    if (api && m.customData.equipmentId) {
      try {
        const coords = m.getLatLng ? m.getLatLng() : m.customData.coords;
        
        // Si le point n'existe pas encore en BDD, le créer
        if (!m.customData.dbPointId) {
          const pointResult = await api.mapPoint.create({
            lat: coords.lat,
            lng: coords.lng,
            description: null
          });
          
          if (pointResult.success && pointResult.data) {
            m.customData.dbPointId = pointResult.data.id;
            console.log("Point créé en BDD avec ID:", pointResult.data.id);
          } else {
            console.error("Erreur création point:", pointResult.error);
            alert("Erreur lors de la sauvegarde du point");
            return;
          }
        }
        
        // Ajouter ou mettre à jour l'équipement sur le point
        if (m.customData.dbPointEquipmentId) {
          // Mise à jour de l'équipement existant
          const updateResult = await api.mapPoint.updateEquipment({
            id: m.customData.dbPointEquipmentId,
            lengthOptionId: m.customData.lengthOptionId,
            quantity: m.customData.quantity
          });
          
          if (!updateResult.success) {
            console.error("Erreur mise à jour équipement:", updateResult.error);
            alert("Erreur lors de la mise à jour de l'équipement");
            return;
          }
          console.log("Équipement mis à jour en BDD");
        } else {
          // Ajout d'un nouvel équipement au point
          const equipResult = await api.mapPoint.addEquipment({
            pointId: m.customData.dbPointId,
            equipmentId: m.customData.equipmentId,
            lengthOptionId: m.customData.lengthOptionId,
            quantity: m.customData.quantity
          });
          
          if (equipResult.success && equipResult.data) {
            m.customData.dbPointEquipmentId = equipResult.data.id;
            console.log("Équipement ajouté en BDD avec ID:", equipResult.data.id);
          } else {
            console.error("Erreur ajout équipement:", equipResult.error);
            alert("Erreur lors de l'ajout de l'équipement");
            return;
          }
        }
      } catch (error) {
        console.error("Erreur lors de la sauvegarde:", error);
        alert("Erreur lors de la sauvegarde: " + error.message);
        return;
      }
    }
    
    m.customData.saved = true;
    if (typeof onSave === "function") onSave(m);
  });

  cancelBtn.addEventListener("click", (evt) => {
    evt.preventDefault();
    if (typeof onCancel === "function") onCancel(m);
  });

  return container;
}

export function createSummaryForMarker(m, equipmentOptions, onEdit, onDelete, api) {
  const data = m.customData || {};
  const container = document.createElement("div");
  container.style.minWidth = "220px";

  // Find equipment and length labels from equipmentOptions
  let equipmentLabel = "";
  let lengthLabel = "";

  if (data.equipmentId && equipmentOptions) {
    const equipment = equipmentOptions.find((e) => String(e.value) === String(data.equipmentId));
    if (equipment) {
      equipmentLabel = equipment.label;
      
      if (data.lengthOptionId && equipment.lengths) {
        const length = equipment.lengths.find((l) => String(l.id) === String(data.lengthOptionId));
        if (length) {
          lengthLabel = length.label || (length.lengthMeters + " m");
        }
      }
    }
  }

  container.innerHTML = `
    <div>
      <div style="font-weight:600; margin-bottom:6px;">Point</div>
      <div><strong>Équipement:</strong> ${equipmentLabel}</div>
      <div><strong>Longueur:</strong> ${lengthLabel}</div>
      <div><strong>Quantité:</strong> ${data.quantity || ""}</div>
      <div style="margin-top:8px; display:flex; gap:6px; justify-content:flex-end;">
        <button id="edit-btn" style="padding:4px 8px;">Modifier</button>
        <button id="delete-btn" style="padding:4px 8px;">Supprimer</button>
      </div>
    </div>
  `;

  const editBtn = container.querySelector("#edit-btn");
  const deleteBtn = container.querySelector("#delete-btn");

  if (editBtn) {
    editBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      if (typeof onEdit === "function") onEdit(m);
    });
  }

  if (deleteBtn) {
    deleteBtn.addEventListener("click", async (ev) => {
      ev.preventDefault();
      
      // Supprimer de la BDD si le point est persisté
      if (m.customData.dbPointId && api) {
        try {
          const result = await api.mapPoint.delete(m.customData.dbPointId);
          if (!result.success) {
            console.error("Erreur suppression point BDD:", result.error);
          } else {
            console.log("Point supprimé de la BDD");
          }
        } catch (error) {
          console.error("Erreur lors de la suppression:", error);
        }
      }
      
      if (typeof onDelete === "function") onDelete(m);
    });
  }

  return container;
}