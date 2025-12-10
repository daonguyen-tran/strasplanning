import React from "react";
import { X } from "lucide-react";
import { Button } from "./Button";

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  widthClass = "max-w-xl",
  showClose = true,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black bg-opacity-40"
        onClick={onClose}
      />

      <div className={`relative w-full ${widthClass}`}>
        <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
          <div className="flex items-start justify-between px-5 py-4 border-b border-gray-200">
            <div className="space-y-1">
              {title && <h3 className="text-base font-semibold text-gray-900">{title}</h3>}
              {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
            </div>
            {showClose && (
              <Button
                onClick={onClose}
                variant="ghost"
                size="sm"
                className="p-2"
                aria-label="Fermer"
                leftIcon={X}
              />
            )}
          </div>

          <div className="px-5 py-4">{children}</div>

          {footer && (
            <div className="px-5 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-end gap-2">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
