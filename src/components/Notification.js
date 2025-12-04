import { useState, useEffect } from "react";

export function useNotification() {
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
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
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes slideOut {
          from {
            opacity: 1;
            transform: translateY(0);
          }
          to {
            opacity: 0;
            transform: translateY(-20px);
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
        className={`fixed top-20 right-4 z-[10000] ${isExiting ? 'notification-exit' : 'notification-enter'}`}
        style={{ maxWidth: '400px' }}
      >
        <div className={`${bgColor} border-l-4 ${borderColor} rounded-lg shadow-lg p-4 flex items-start gap-3`}>
          {notification.type === 'success' ? (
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
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" 
              />
            </svg>
          ) : (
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
