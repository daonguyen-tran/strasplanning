import { useState, useEffect } from "react";
import { Download } from "lucide-react";
import AnimatedButton from "../ui/AnimatedButton";
import { TIMEOUTS } from "../../utils/constants";

export default function ImportButton() {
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
        console.log('Import request sent successfully');
      }
    } catch (error) {
      console.error('Import error:', error);
    } finally {
      setTimeout(() => setIsImporting(false), TIMEOUTS.IMPORT_FEEDBACK);
    }
  };

  // Don't show button if no devices connected
  if (!hasConnectedDevices) {
    return null;
  }

  const icon = <Download className="w-5 h-5" />;

  return (
    <AnimatedButton
      onClick={handleImport}
      icon={icon}
      label={isImporting ? 'Import...' : 'Importer'}
      isActive={isImporting}
      disabled={isImporting}
    />
  );
}
