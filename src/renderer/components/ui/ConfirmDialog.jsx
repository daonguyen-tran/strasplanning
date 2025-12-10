import React from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { Modal } from "./Modal";
import { Button } from "./Button";

/**
 * ConfirmDialog - Modal de confirmation avant suppression
 * Design monochrome cohérent avec l'application
 */
export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirmer la suppression",
  message = "Êtes-vous sûr de vouloir supprimer cet élément ?",
  confirmLabel = "Supprimer",
  cancelLabel = "Annuler",
  variant = "danger", // 'danger' | 'warning' | 'info'
  details = null, // Tableau de détails à afficher
}) {
  if (!isOpen) return null;

  const variantStyles = {
    danger: {
      icon: Trash2,
      iconBg: "bg-red-100",
      iconColor: "text-red-500",
      buttonVariant: "danger",
    },
    warning: {
      icon: AlertTriangle,
      iconBg: "bg-yellow-100",
      iconColor: "text-yellow-600",
      buttonVariant: "secondary",
    },
    info: {
      icon: AlertTriangle,
      iconBg: "bg-gray-100",
      iconColor: "text-gray-600",
      buttonVariant: "secondary",
    },
  };

  const styles = variantStyles[variant] || variantStyles.danger;
  const Icon = styles.icon;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      widthClass="max-w-md"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className={`w-11 h-11 rounded-full ${styles.iconBg} flex items-center justify-center`}>
            <Icon size={20} className={styles.iconColor} />
          </div>
          <div className="flex-1">
            <p className="text-sm text-gray-700">{message}</p>
            {details && details.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3 mt-3">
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
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="muted" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant={styles.buttonVariant}
            onClick={() => {
              onConfirm?.();
              onClose?.();
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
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
    onConfirm: () => { },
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
