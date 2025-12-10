import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

/**
 * ConfirmDialog - Modal de confirmation avant suppression
 * Design monochrome cohérent avec l'application
 */
export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirmer la suppression',
  message = 'Êtes-vous sûr de vouloir supprimer cet élément ?',
  confirmLabel = 'Supprimer',
  cancelLabel = 'Annuler',
  variant = 'danger', // 'danger' | 'warning' | 'info'
  details = null, // Tableau de détails à afficher
}) {
  if (!isOpen) return null;

  const variantStyles = {
    danger: {
      icon: Trash2,
      iconBg: 'bg-gray-100',
      iconColor: 'text-gray-600',
      confirmBg: 'bg-gray-900 hover:bg-black',
    },
    warning: {
      icon: AlertTriangle,
      iconBg: 'bg-yellow-100',
      iconColor: 'text-yellow-600',
      confirmBg: 'bg-yellow-600 hover:bg-yellow-700',
    },
    info: {
      icon: AlertTriangle,
      iconBg: 'bg-gray-100',
      iconColor: 'text-gray-600',
      confirmBg: 'bg-gray-900 hover:bg-black',
    },
  };

  const styles = variantStyles[variant] || variantStyles.danger;
  const Icon = styles.icon;

  return (
    <div className="fixed inset-0 z-[10002] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-30"
        onClick={onClose}
      />
      
      {/* Dialog */}
      <div 
        className="relative bg-white rounded-xl shadow-2xl max-w-md w-full"
        style={{ animation: 'dialogFadeIn 0.2s ease-out' }}
      >
        <style>{`
          @keyframes dialogFadeIn {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
          }
        `}</style>

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg p-1 transition-colors"
        >
          <X size={18} />
        </button>

        <div className="p-6">
          {/* Icon */}
          <div className={`w-12 h-12 rounded-full ${styles.iconBg} flex items-center justify-center mb-4`}>
            <Icon size={24} className={styles.iconColor} />
          </div>

          {/* Title */}
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {title}
          </h3>

          {/* Message */}
          <p className="text-sm text-gray-600 mb-4">
            {message}
          </p>

          {/* Details (optional) */}
          {details && details.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-3 mb-4">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                Éléments concernés
              </div>
              <ul className="space-y-1">
                {details.map((detail, index) => (
                  <li key={index} className="text-sm text-gray-700 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full" />
                    {detail}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 transition-colors text-sm"
            >
              {cancelLabel}
            </button>
            <button
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className={`flex-1 px-4 py-2 ${styles.confirmBg} text-white font-medium rounded-lg transition-colors text-sm`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Hook pour utiliser ConfirmDialog facilement
 */
export function useConfirmDialog() {
  const [dialogProps, setDialogProps] = React.useState({
    isOpen: false,
    title: '',
    message: '',
    details: null,
    onConfirm: () => {},
  });

  const confirm = ({ title, message, details, onConfirm, variant = 'danger' }) => {
    return new Promise((resolve) => {
      setDialogProps({
        isOpen: true,
        title,
        message,
        details,
        variant,
        onConfirm: () => {
          if (onConfirm) onConfirm();
          resolve(true);
        },
      });
    });
  };

  const close = () => {
    setDialogProps(prev => ({ ...prev, isOpen: false }));
  };

  const DialogComponent = () => (
    <ConfirmDialog
      {...dialogProps}
      onClose={close}
    />
  );

  return { confirm, DialogComponent };
}
