import { useEffect, useCallback } from 'react';

/**
 * useKeyboardShortcuts - Hook pour gérer les raccourcis clavier globaux
 * 
 * @param {Object} shortcuts - Objet avec les raccourcis et leurs handlers
 * @param {Object} options - Options de configuration
 * @param {boolean} options.enabled - Active/désactive les raccourcis
 * @param {boolean} options.preventDefault - Empêche le comportement par défaut
 * 
 * Exemple d'utilisation:
 * useKeyboardShortcuts({
 *   'Escape': () => handleClose(),
 *   'Delete': () => handleDelete(),
 *   'ctrl+s': () => handleSave(),
 * });
 */
export default function useKeyboardShortcuts(shortcuts = {}, options = {}) {
  const { enabled = true, preventDefault = true } = options;

  const handleKeyDown = useCallback((event) => {
    if (!enabled) return;

    // Ignorer si on est dans un input, textarea ou élément éditable
    const target = event.target;
    const isEditable = 
      target.tagName === 'INPUT' || 
      target.tagName === 'TEXTAREA' || 
      target.isContentEditable ||
      target.closest('[contenteditable="true"]');

    // Construire la clé du raccourci
    const parts = [];
    if (event.ctrlKey || event.metaKey) parts.push('ctrl');
    if (event.altKey) parts.push('alt');
    if (event.shiftKey) parts.push('shift');
    parts.push(event.key);
    
    const shortcutKey = parts.join('+').toLowerCase();
    const simpleKey = event.key;

    // Chercher le handler correspondant
    let handler = shortcuts[shortcutKey] || shortcuts[simpleKey];
    
    // Pour Escape, permettre même dans les inputs
    if (simpleKey === 'Escape' && shortcuts['Escape']) {
      handler = shortcuts['Escape'];
    } else if (isEditable && simpleKey !== 'Escape') {
      return; // Ne pas intercepter les autres touches dans les inputs
    }

    if (handler) {
      if (preventDefault) {
        event.preventDefault();
      }
      handler(event);
    }
  }, [shortcuts, enabled, preventDefault]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyDown]);
}

/**
 * SHORTCUTS - Constantes pour les raccourcis courants
 */
export const SHORTCUTS = {
  ESCAPE: 'Escape',
  DELETE: 'Delete',
  BACKSPACE: 'Backspace',
  SAVE: 'ctrl+s',
  UNDO: 'ctrl+z',
  REDO: 'ctrl+shift+z',
  SELECT_ALL: 'ctrl+a',
};

/**
 * Composant helper pour afficher les raccourcis clavier
 */
export function KeyboardShortcutHint({ shortcut, className = '' }) {
  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  
  const formatShortcut = (s) => {
    return s
      .replace('ctrl', isMac ? '⌘' : 'Ctrl')
      .replace('alt', isMac ? '⌥' : 'Alt')
      .replace('shift', isMac ? '⇧' : 'Shift')
      .replace('Escape', 'Échap')
      .replace('Delete', 'Suppr')
      .replace('+', ' + ');
  };

  return (
    <kbd className={`inline-flex items-center px-1.5 py-0.5 text-xs font-mono bg-gray-100 text-gray-600 rounded ${className}`}>
      {formatShortcut(shortcut)}
    </kbd>
  );
}
