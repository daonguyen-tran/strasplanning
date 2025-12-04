import { useState, useEffect } from "react";
import api from "../services/api";

/**
 * Hook pour gérer l'authentification de l'application
 * @param {Function} showNotification - Fonction pour afficher les notifications
 */
export function useAuth(showNotification) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSetupMode, setIsSetupMode] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Vérifier l'authentification au montage
  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log('[useAuth] Checking if admin exists...');
        const result = await api.auth.checkAdminExists();
        console.log('[useAuth] Result:', result);
        if (result.success) {
          console.log('[useAuth] Admin exists:', result.exists);
          console.log('[useAuth] Setup mode:', !result.exists);
          setIsSetupMode(!result.exists);
        }
      } catch (error) {
        console.error("[useAuth] Error checking auth:", error);
      } finally {
        setAuthLoading(false);
      }
    };
    checkAuth();
  }, []);

  const handleCreateAdmin = async (username, password) => {
    try {
      const result = await api.auth.createAdmin(username, password);
      if (result.success) {
        setIsAuthenticated(true);
        setIsSetupMode(false);
        showNotification("Compte administrateur créé avec succès", "success");
      } else {
        throw new Error(result.error || "Erreur lors de la création du compte");
      }
    } catch (error) {
      throw error;
    }
  };

  const handleLogin = async (username, password) => {
    try {
      const result = await api.auth.login(username, password);
      if (result.success) {
        setIsAuthenticated(true);
        showNotification(`Bienvenue ${result.user.username}`, "success");
      } else {
        showNotification(result.error || "Identifiants invalides", "error");
      }
    } catch (error) {
      console.error("Login error:", error);
      showNotification("Erreur de connexion: " + error.message, "error");
    }
  };

  return {
    isAuthenticated,
    isSetupMode,
    authLoading,
    handleLogin,
    handleCreateAdmin,
  };
}
