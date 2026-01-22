import React, { useState, useEffect } from 'react';
import { X, Save, Trash2, Clock, Gauge, Route as RouteIcon } from 'lucide-react';
import { Input } from '../ui/Input';

// Couleurs prédéfinies pour les parcours
const COURSE_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
  '#DFE6E9', '#74B9FF', '#A29BFE', '#FD79A8', '#FDCB6E',
  '#6C5CE7', '#00B894', '#00CEC9', '#0984E3', '#E17055',
  '#F39C12', '#E74C3C', '#9B59B6', '#3498DB', '#1ABC9C',
];

/**
 * CourseEditModal - Modal pour modifier les détails d'un parcours existant
 */
export default function CourseEditModal({ 
  isOpen, 
  onClose, 
  onSave,
  onDelete,
  course 
}) {
  const [courseName, setCourseName] = useState('');
  const [courseColor, setCourseColor] = useState(COURSE_COLORS[0]);
  const [startTime, setStartTime] = useState('');
  const [minSpeed, setMinSpeed] = useState('5');
  const [maxSpeed, setMaxSpeed] = useState('15');
  const [errors, setErrors] = useState({});

  // Load course data when modal opens or course changes
  useEffect(() => {
    if (isOpen && course) {
      setCourseName(course.name || '');
      setCourseColor(course.color || COURSE_COLORS[0]);
      
      // Format datetime for input
      if (course.startTime) {
        const date = new Date(course.startTime);
        const formatted = date.toISOString().slice(0, 16);
        setStartTime(formatted);
      }
      
      setMinSpeed(course.minSpeed?.toString() || '5');
      setMaxSpeed(course.maxSpeed?.toString() || '15');
      setErrors({});
    }
  }, [isOpen, course]);

  const validateForm = () => {
    const newErrors = {};
    
    if (!courseName.trim()) {
      newErrors.courseName = 'Le nom du parcours est requis';
    }
    
    if (!startTime) {
      newErrors.startTime = 'L\'heure de début est requise';
    }
    
    const minSpeedNum = parseFloat(minSpeed);
    const maxSpeedNum = parseFloat(maxSpeed);
    
    if (isNaN(minSpeedNum) || minSpeedNum <= 0) {
      newErrors.minSpeed = 'La vitesse min doit être positive';
    }
    
    if (isNaN(maxSpeedNum) || maxSpeedNum <= 0) {
      newErrors.maxSpeed = 'La vitesse max doit être positive';
    }
    
    if (minSpeedNum > maxSpeedNum) {
      newErrors.minSpeed = 'La vitesse min ne peut pas être supérieure à la vitesse max';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validateForm()) {
      return;
    }

    onSave({
      id: course.id,
      name: courseName.trim(),
      color: courseColor,
      startTime: new Date(startTime).toISOString(),
      minSpeed: parseFloat(minSpeed),
      maxSpeed: parseFloat(maxSpeed),
    });
    onClose();
  };

  const handleDelete = () => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer le parcours "${courseName}" ?`)) {
      onDelete(course.id);
      onClose();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && courseName.trim()) {
      handleSave();
    }
  };

  if (!isOpen || !course) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999]"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <RouteIcon className="w-5 h-5 text-gray-600" />
            <h2 className="text-xl font-semibold text-gray-800">
              Modifier le Parcours
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          {/* Nom du parcours */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nom du parcours *
            </label>
            <Input
              type="text"
              value={courseName}
              onChange={(e) => setCourseName(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ex: Parcours Marathon, Circuit A..."
              className={errors.courseName ? 'border-red-500' : ''}
              autoFocus
            />
            {errors.courseName && (
              <p className="text-red-500 text-xs mt-1">{errors.courseName}</p>
            )}
          </div>

          {/* Heure de début */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-600" />
              Heure de début *
            </label>
            <Input
              type="datetime-local"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className={errors.startTime ? 'border-red-500' : ''}
            />
            {errors.startTime && (
              <p className="text-red-500 text-xs mt-1">{errors.startTime}</p>
            )}
          </div>

          {/* Vitesses */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                <Gauge className="w-4 h-4 text-gray-600" />
                Vitesse min (km/h) *
              </label>
              <Input
                type="number"
                step="0.1"
                min="0"
                value={minSpeed}
                onChange={(e) => setMinSpeed(e.target.value)}
                className={errors.minSpeed ? 'border-red-500' : ''}
              />
              {errors.minSpeed && (
                <p className="text-red-500 text-xs mt-1">{errors.minSpeed}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
                <Gauge className="w-4 h-4 text-gray-600" />
                Vitesse max (km/h) *
              </label>
              <Input
                type="number"
                step="0.1"
                min="0"
                value={maxSpeed}
                onChange={(e) => setMaxSpeed(e.target.value)}
                className={errors.maxSpeed ? 'border-red-500' : ''}
              />
              {errors.maxSpeed && (
                <p className="text-red-500 text-xs mt-1">{errors.maxSpeed}</p>
              )}
            </div>
          </div>

          {/* Couleur */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Couleur du tracé
            </label>
            <div className="grid grid-cols-10 gap-2">
              {COURSE_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => setCourseColor(color)}
                  className={`w-8 h-8 rounded-md border-2 transition-all ${
                    courseColor === color
                      ? 'border-gray-800 scale-110 shadow-md'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </div>

          {/* Info */}
          <div className="bg-gray-50 border border-gray-200 rounded-md p-3">
            <p className="text-xs text-gray-600">
              <strong>Info :</strong> Les vitesses min et max permettent de calculer 
              l'heure à partir de laquelle le dernier participant est passé à un endroit donné du parcours.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
          <button
            onClick={handleDelete}
            className="px-2.5 py-1.5 text-xs font-medium text-red-500 bg-red-100 border border-red-200 rounded-lg hover:bg-red-200 transition-colors inline-flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Supprimer
          </button>
          
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleSave}
              disabled={!courseName.trim()}
              className="px-4 py-2 text-sm font-medium text-white bg-gray-800 rounded-md hover:bg-gray-900 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
