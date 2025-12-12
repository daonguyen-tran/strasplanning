import AnimatedButton from "../ui/AnimatedButton";
import { LogOut } from "lucide-react";
import { LoadingScreen } from "../app-shell/LoadingScreen";
import { useState } from "react";

const handleLogout = () => {
    window.electronAPI.invoke('auth:logout').then(() => {
        window.location.reload();
    });
};

export default function LogoutButton() {
    const [isLoading, setIsLoading] = useState(false);
    return (
        <div>
            {isLoading && <LoadingScreen fullScreen={true} background={false} />}
            <AnimatedButton onClick={() => {
                setIsLoading(true);
                handleLogout();
            }} icon={<LogOut size={20} />} label="Déconnexion" />
        </div>
    );
}