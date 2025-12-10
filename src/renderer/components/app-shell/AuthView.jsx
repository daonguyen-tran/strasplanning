import StaticOfflineMap from "../map/StaticOfflineMap";
import AuthModal from "../modals/AuthModal";
import { Notification } from "../feedback/Notification";

export function AuthView({
  selectedLocation,
  previewLocation,
  restoreViewRef,
  exportPDFRef,
  mapRefreshTrigger,
  isSetupMode,
  onLogin,
  onCreateAdmin,
  notification,
  onCloseNotification,
}) {
  return (
    <>
      <StaticOfflineMap
        selectedLocation={selectedLocation}
        previewLocation={previewLocation}
        onRestoreView={restoreViewRef}
        onExportRef={exportPDFRef}
        refreshTrigger={mapRefreshTrigger}
      />
      <AuthModal
        isSetup={isSetupMode}
        onLogin={onLogin}
        onCreateAdmin={onCreateAdmin}
      />
      <Notification
        notification={notification}
        onClose={onCloseNotification}
      />
    </>
  );
}
