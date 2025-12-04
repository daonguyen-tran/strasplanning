import { useState, useEffect } from "react";

export default function ImportButton() {
  const [isHovered, setIsHovered] = useState(false);
  const [hasConnectedDevices, setHasConnectedDevices] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    // Check for connected devices every 2 seconds
    const interval = setInterval(async () => {
      try {
        const count = await window.electronAPI.invoke('sync:getConnectedCount');
        setHasConnectedDevices(count > 0);
      } catch (error) {
        console.error('Error checking connected devices:', error);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const handleImport = async () => {
    if (isImporting) return;

    setIsImporting(true);
    try {
      const result = await window.electronAPI.invoke('sync:requestFromMobile');
      if (result.success) {
        // Show success notification
        console.log('Import request sent successfully');
      }
    } catch (error) {
      console.error('Import error:', error);
      alert('Erreur lors de l\'importation');
    } finally {
      // Keep importing state for 3 seconds to show feedback
      setTimeout(() => setIsImporting(false), 3000);
    }
  };

  // Don't show button if no devices connected
  if (!hasConnectedDevices) {
    return null;
  }

  return (
    <>
      <style>{`
        @keyframes grow {
          from {
            opacity: 0;
            transform: scale(0.8) translateX(10px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateX(0);
          }
        }
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
        .import-button {
          animation: grow 0.3s ease-out;
          overflow: hidden;
        }
        .import-button.importing {
          animation: pulse 1.5s ease-in-out infinite;
        }
      `}</style>

      <button
        onClick={handleImport}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        disabled={isImporting}
        className={`import-button transition-all duration-300 ${isHovered || isImporting ? 'w-32' : 'w-10'
          } px-2 py-2 border border-gray-300 rounded-3xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white flex items-center justify-center h-10 text-gray-500 ${isImporting ? 'importing cursor-wait' : 'hover:bg-gray-50'
          }`}
        title="Importer depuis mobile"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M5 9.98193V19.9819H19V9.98193H15V7.98193H21V21.9819H3V7.98193H9V9.98193H5Z"
            fill="currentColor"
          />
          <path
            d="M13.0001 2H11.0001V14.0531L8.46451 11.5175L7.05029 12.9317L12 17.8815L16.9498 12.9317L15.5356 11.5175L13.0001 14.053V2Z"
            fill="currentColor"
          />
        </svg>
        {(isHovered || isImporting) && (
          <span className="text-sm ml-2 whitespace-nowrap">
            {isImporting ? 'Import...' : 'Importer'}
          </span>
        )}
      </button>
    </>
  );
}
