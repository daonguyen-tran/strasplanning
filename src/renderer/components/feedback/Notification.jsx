import { useState, useEffect } from "react";
import { CheckCircle, AlertCircle, X } from "lucide-react";

export function useNotification() {
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = 'success') => {
    // Désactiver toutes les notifications
    return;
    // Only show error, warning notifications - skip success toasts
    // if (type === 'success') {
    //   return;
    // }
    // setNotification({ message, type });
    // setTimeout(() => setNotification(null), 4000);
  };

  return { notification, showNotification };
}

export function Notification({ notification, onClose }) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    if (notification) {
      setIsExiting(false);
      const timer = setTimeout(() => {
        setIsExiting(true);
        setTimeout(onClose, 300);
      }, 3700);
      return () => clearTimeout(timer);
    }
  }, [notification, onClose]);

  if (!notification) return null;

  const bgColor = notification.type === 'success' ? 'bg-green-50' : 'bg-red-50';
  const borderColor = notification.type === 'success' ? 'border-green-500' : 'border-red-500';
  const textColor = notification.type === 'success' ? 'text-green-800' : 'text-red-800';
  const iconColor = notification.type === 'success' ? 'text-green-500' : 'text-red-500';

  return (
    <>
      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-50%) translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
        }
        @keyframes slideOut {
          from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
          }
          to {
            opacity: 0;
            transform: translateX(-50%) translateY(20px);
          }
        }
        .notification-enter {
          animation: slideIn 0.3s ease-out;
        }
        .notification-exit {
          animation: slideOut 0.3s ease-out;
        }
      `}</style>
      
      <div 
        className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[10000] max-w-md ${isExiting ? 'notification-exit' : 'notification-enter'}`}
      >
        <div className={`${bgColor} border-l-4 ${borderColor} rounded-lg shadow-lg p-4 flex items-start gap-3`}>
          {notification.type === 'success' ? (
            <CheckCircle className={`w-6 h-6 ${iconColor} flex-shrink-0`} />
          ) : (
            <AlertCircle className={`w-6 h-6 ${iconColor} flex-shrink-0`} />
          )}
          <div className="flex-1">
            <p className={`${textColor} text-sm font-medium`}>
              {notification.message}
            </p>
          </div>
          <button
            onClick={() => {
              setIsExiting(true);
              setTimeout(onClose, 300);
            }}
            className={`${textColor} hover:opacity-70 transition-opacity flex-shrink-0`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </>
  );
}
