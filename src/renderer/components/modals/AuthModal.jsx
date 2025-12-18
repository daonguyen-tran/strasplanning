import React, { useState } from "react";
import { User, Lock } from "lucide-react";
import { Input } from "../ui/Input";

const AuthModal = ({ isSetup, onLogin, onCreateAdmin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Tous les champs sont requis");
      return;
    }

    if (isSetup) {
      if (password !== confirmPassword) {
        setError("Les mots de passe ne correspondent pas");
        return;
      }
      if (password.length < 4) {
        setError("Le mot de passe doit contenir au moins 4 caractères");
        return;
      }
    }

    setIsLoading(true);
    try {
      if (isSetup) {
        await onCreateAdmin(username, password);
      } else {
        await onLogin(username, password);
      }
    } catch (err) {
      setError(err.message || "Une erreur est survenue");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-transparent backdrop-blur-sm flex items-center justify-center z-[10000]">
      <div className="w-full max-w-md px-5 animate-[slideUp_0.4s_cubic-bezier(0.16,1,0.3,1)]">
        <div className="bg-white border border-gray-300 rounded-3xl shadow-2xl p-12 relative">
          <div className="text-center mb-8">
            {!window.electronAPI && (
              <div className="mb-4 p-2 bg-yellow-100 text-yellow-800 rounded text-xs">
                Mode navigateur détecté (Electron API indisponible)
              </div>
            )}
            {process.env.NODE_ENV === 'development' && (
              <div className="mb-4 px-4 py-3 bg-yellow-50 border border-yellow-200 rounded-3xl text-yellow-800 text-sm font-medium">
                Mode developpement actif - Si SKIP_AUTH est activé, vous pouvez <button className="underline font-bold" onClick={() => { onLogin('skip', 'skip') }}>vous connecter</button>.
              </div>
            )}

            <h1 className="text-3xl font-bold text-gray-800 mb-2">
              {isSetup ? "Configuration initiale" : "Nidhoggr"}
            </h1>
            <p className="text-gray-500">
              {isSetup
                ? "Créez votre compte administrateur"
                : "Connectez-vous pour continuer"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="relative">
              <Input
                leftIcon={User}
                placeholder="Nom d'utilisateur"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
                maxLength={60}
                autoFocus
                className="rounded-3xl pl-12 pr-4 py-3"
              />
            </div>

            <div className="relative">
              <Input
                type="password"
                leftIcon={Lock}
                placeholder="Mot de passe"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                maxLength={128}
                className="rounded-3xl pl-12 pr-4 py-3"
              />
            </div>

            {isSetup && (
              <div className="relative">
                <Input
                  type="password"
                  leftIcon={Lock}
                  placeholder="Confirmer le mot de passe"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isLoading}
                  maxLength={128}
                  className="rounded-3xl pl-12 pr-4 py-3"
                />
              </div>
            )}

            {error && (
              <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-3xl text-red-600 text-sm font-medium animate-[shake_0.4s]">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 px-6 text-white font-semibold bg-gray-700 hover:bg-gray-800 rounded-3xl transition-all hover:shadow-lg disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:shadow-none flex items-center justify-center mt-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isSetup ? (
                "Créer le compte"
              ) : (
                "Se connecter"
              )}
            </button>
          </form>
        </div>
      </div>

      <style>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-4px); }
          20%, 40%, 60%, 80% { transform: translateX(4px); }
        }
      `}</style>
    </div>
  );
};

export default AuthModal;
