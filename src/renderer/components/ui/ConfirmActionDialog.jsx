import React from "react";
import { AlertTriangle, CheckCircle, Info, Save } from "lucide-react";
import { Modal } from "./Modal";
import { Button } from "./Button";

/**
 * ConfirmActionDialog - Modal de confirmation pour actions (création/modification)
 * Design monochrome cohérent avec l'application
 */
export default function ConfirmActionDialog({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirmer l'action",
  message = "Voulez-vous continuer ?",
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  variant = "warning", // 'warning' | 'info' | 'success'
  details = null, // Tableau de détails à afficher
}) {
  if (!isOpen) return null;

  const variantStyles = {
    warning: {
      icon: AlertTriangle,
      iconBg: "bg-yellow-100",
      iconColor: "text-yellow-600",
      buttonVariant: "secondary",
    },
    info: {
      icon: Info,
      iconBg: "bg-blue-100",
      iconColor: "text-blue-600",
      buttonVariant: "secondary",
    },
    success: {
      icon: CheckCircle,
      iconBg: "bg-green-100",
      iconColor: "text-green-600",
      buttonVariant: "secondary",
    },
  };

  const styles = variantStyles[variant] || variantStyles.warning;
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
          <div
            className={`w-11 h-11 rounded-full ${styles.iconBg} flex items-center justify-center flex-shrink-0`}
          >
            <Icon size={20} className={styles.iconColor} />
          </div>
          <div className="flex-1">
            <p className="text-sm text-gray-700 whitespace-pre-line">
              {message}
            </p>
            {details && details.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-3 mt-3">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                  Détails
                </div>
                <ul className="space-y-1">
                  {details.map((detail, index) => (
                    <li
                      key={index}
                      className="text-sm text-gray-700 flex items-center gap-2"
                    >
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
            leftIcon={Save}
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
 * Hook pour utiliser ConfirmActionDialog facilement
 */
export function useConfirmActionDialog() {
  const [dialogProps, setDialogProps] = React.useState({
    isOpen: false,
    title: "",
    message: "",
    details: null,
    variant: "warning",
    confirmLabel: "Confirmer",
    cancelLabel: "Annuler",
  });

  const confirm = ({
    title,
    message,
    details,
    variant = "warning",
    confirmLabel = "Confirmer",
    cancelLabel = "Annuler",
  }) => {
    return new Promise((resolve) => {
      setDialogProps({
        isOpen: true,
        title,
        message,
        details,
        variant,
        confirmLabel,
        cancelLabel,
        onConfirm: () => {
          setDialogProps((prev) => ({ ...prev, isOpen: false }));
          resolve(true);
        },
        onClose: () => {
          setDialogProps((prev) => ({ ...prev, isOpen: false }));
          resolve(false);
        },
      });
    });
  };

  const DialogComponent = () => <ConfirmActionDialog {...dialogProps} />;

  return { confirm, DialogComponent };
}
