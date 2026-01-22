const { ipcMain, dialog } = require("electron");
const fs = require("fs").promises;
const path = require("path");
const { generateTeamSchedulePdf } = require("../services/teamPdfGenerator");

function registerTeamPdfHandlers() {
  // Generate team schedule PDF
  ipcMain.handle("team:generateSchedulePdf", async (event, params) => {
    try {
      const { teamIds, eventIds, options } = params;

      if (!teamIds || teamIds.length === 0) {
        return {
          success: false,
          error: "Aucune équipe sélectionnée",
        };
      }

      // Generate PDF
      const pdfBuffer = await generateTeamSchedulePdf({
        teamIds,
        eventIds: eventIds || [],
        options: options || {},
      });

      // Show save dialog
      const { filePath, canceled } = await dialog.showSaveDialog({
        title: "Enregistrer le planning",
        defaultPath: `Planning_Equipes_${
          new Date().toISOString().split("T")[0]
        }.pdf`,
        filters: [
          { name: "PDF Files", extensions: ["pdf"] },
          { name: "All Files", extensions: ["*"] },
        ],
      });

      if (canceled || !filePath) {
        return {
          success: false,
          error: "Enregistrement annulé",
        };
      }

      // Save PDF file
      await fs.writeFile(filePath, pdfBuffer);

      return {
        success: true,
        message: "Planning généré avec succès",
        filePath,
      };
    } catch (error) {
      console.error("Error generating team schedule PDF:", error);
      return {
        success: false,
        error: error.message || "Erreur lors de la génération du PDF",
      };
    }
  });
}

module.exports = {
  registerTeamPdfHandlers,
};
