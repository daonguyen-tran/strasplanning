import { useState } from "react";

/**
 * Composant bouton animé réutilisable avec expansion au survol
 * @param {Function} onClick - Callback au clic
 * @param {ReactNode} icon - Icône SVG à afficher
 * @param {string} label - Texte du label
 * @param {boolean} isActive - État actif du bouton
 * @param {boolean} disabled - Bouton désactivé
 * @param {string} className - Classes CSS supplémentaires
 */
export default function AnimatedButton({ 
  onClick, 
  icon, 
  label, 
  isActive = false, 
  disabled = false,
  className = "" 
}) {
  const [isHovered, setIsHovered] = useState(false);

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
        .animated-button {
          animation: grow 0.3s ease-out;
          overflow: hidden;
        }
        .animated-button.active {
          animation: pulse 1.5s ease-in-out infinite;
        }
      `}</style>

      <button
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        disabled={disabled}
        className={`animated-button transition-all duration-300 ${
          isHovered || isActive ? 'w-32' : 'w-10'
        } px-2 py-2 border border-gray-300 rounded-3xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white flex items-center justify-center h-10 text-gray-500 ${
          isActive ? 'active cursor-wait' : 'hover:bg-gray-50'
        } ${className}`}
      >
        {icon}
        {(isHovered || isActive) && (
          <span className="text-sm ml-2 whitespace-nowrap">{label}</span>
        )}
      </button>
    </>
  );
}
