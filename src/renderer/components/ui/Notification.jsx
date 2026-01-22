import { useEffect } from "react";
import { CheckCircle, XCircle, X } from "lucide-react";

/**
 * Notification component with monochrome style
 * @param {Object} props
 * @param {string} props.type - 'success' or 'error'
 * @param {string} props.message - Message to display
 * @param {Function} props.onClose - Callback when notification is closed
 * @param {number} props.duration - Auto-close duration in ms (default: 5000)
 */
export function Notification({
  type = "success",
  message,
  onClose,
  duration = 5000,
}) {
  useEffect(() => {
    if (duration && duration > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, onClose]);

  const isSuccess = type === "success";

  return (
    <div className="fixed top-4 right-4 z-[9999] animate-slide-in">
      <div
        className={`
          flex items-center gap-3 min-w-[320px] max-w-md
          px-4 py-3 rounded-lg shadow-lg
          ${
            isSuccess
              ? "bg-white border-2 border-gray-800"
              : "bg-gray-900 border-2 border-gray-700"
          }
        `}
      >
        {/* Icon */}
        <div className="flex-shrink-0">
          {isSuccess ? (
            <CheckCircle size={24} className="text-gray-800" />
          ) : (
            <XCircle size={24} className="text-red-500" />
          )}
        </div>

        {/* Message */}
        <div className="flex-1 min-w-0">
          <p
            className={`text-sm font-medium ${
              isSuccess ? "text-gray-800" : "text-white"
            }`}
          >
            {message}
          </p>
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className={`
            flex-shrink-0 p-1 rounded transition-colors
            ${
              isSuccess
                ? "hover:bg-gray-100 text-gray-600"
                : "hover:bg-gray-800 text-gray-400"
            }
          `}
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
