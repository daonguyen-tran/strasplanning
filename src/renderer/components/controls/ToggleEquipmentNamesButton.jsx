import { Eye, EyeOff } from "lucide-react";
import AnimatedButton from "../ui/AnimatedButton";

export default function ToggleEquipmentNamesButton({ showNames, onToggle }) {
  const icon = showNames ? (
    <Eye className="w-5 h-5" />
  ) : (
    <EyeOff className="w-5 h-5" />
  );

  const label = showNames ? "Équipements visibles" : "Équipements cachés";

  return (
    <AnimatedButton
      onClick={onToggle}
      icon={icon}
      label={label}
      isActive={false}
    />
  );
}
