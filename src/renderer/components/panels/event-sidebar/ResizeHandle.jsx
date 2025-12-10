import { forwardRef } from "react";
import { GripVertical } from "lucide-react";

export const ResizeHandle = forwardRef(function ResizeHandle(
  { onMouseDown, isResizing },
  ref
) {
  return (
    <div
      ref={ref}
      onMouseDown={onMouseDown}
      className={`absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-gray-300 transition-colors ${isResizing ? "bg-gray-400" : "bg-transparent"
        }`}
      style={{ zIndex: 10 }}
    >
      <div className="absolute top-1/2 right-0 transform -translate-y-1/2 -translate-x-1/2 w-4 h-8 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
        <GripVertical size={12} className="text-gray-400" />
      </div>
    </div>
  );
});
