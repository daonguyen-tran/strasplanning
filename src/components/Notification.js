import { useState, useEffect } from "react";

export function useNotification() {
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = 'error') => {
    // Ne montrer que les erreurs
    if (type !== 'error') return;
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  return { notification, showNotification };
}

export function Notification({ notification, onClose }) {
  const [isExiting, setIsExiting] = useState(false);
  const isDev = process.env.NODE_ENV === 'development';

  useEffect(() => {
    if (notification) {
      setIsExiting(false);
      const timer = setTimeout(() => {
        setIsExiting(true);
        setTimeout(onClose, 300);
      }, isDev ? 8000 : 3700); // Plus long en dev pour lire les détails
      return () => clearTimeout(timer);
    }
  }, [notification, onClose, isDev]);

  if (!notification) return null;

  // Uniquement style erreur
  const bgColor = 'bg-red-50';
  const borderColor = 'border-red-500';
  const textColor = 'text-red-800';
  const iconColor = 'text-red-500';

  return (
    <>
      <style>{`
        @keyframes slideInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes slideOutDown {
          from {
            opacity: 1;
            transform: translateY(0);
          }
          to {
            opacity: 0;
            transform: translateY(20px);
          }
        }
        .notification-enter {
          animation: slideInUp 0.3s ease-out;
        }
        .notification-exit {
          animation: slideOutDown 0.3s ease-out;
        }
      `}</style>
      
      <div 
        className={`fixed bottom-8 left-1/2 transform -translate-x-1/2 z-[10000] ${isExiting ? 'notification-exit' : 'notification-enter'}`}
        style={{ maxWidth: '400px' }}
      >
        <div className={`${bgColor} border-l-4 ${borderColor} rounded-lg shadow-lg p-4 flex items-start gap-3`}>
          <svg 
            className={`w-6 h-6 ${iconColor} flex-shrink-0`} 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" 
            />
          </svg>
          <div className="flex-1">
            <p className={`${textColor} text-sm font-medium`}>
              {notification.message}
            </p>
            {isDev && notification.details && (
              <pre className="mt-2 text-xs text-red-600 bg-red-100 p-2 rounded overflow-x-auto max-h-32 overflow-y-auto">
                {typeof notification.details === 'string' 
                  ? notification.details 
                  : JSON.stringify(notification.details, null, 2)}
              </pre>
            )}
          </div>
          <button
            onClick={() => {
              setIsExiting(true);
              setTimeout(onClose, 300);
            }}
            className={`${textColor} hover:opacity-70 transition-opacity flex-shrink-0`}
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path 
                fillRule="evenodd" 
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" 
                clipRule="evenodd" 
              />
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
