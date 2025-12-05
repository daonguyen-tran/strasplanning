import { useState } from "react";
import { Upload } from "lucide-react";
import AnimatedButton from "./common/AnimatedButton";

export default function ExportPDFExcelButton({ onExportPDF, onExportExcel }) {
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  const icon = <Upload className="w-5 h-5" />;

  return (
    <div className="flex flex-col gap-2 items-end">
      <AnimatedButton
        onClick={() => setIsPopupOpen(true)}
        icon={icon}
        label="Exporter"
        isActive={isPopupOpen}
      />
      {isPopupOpen && (
        <SelectExportFormat
          onExportPDF={onExportPDF}
          onExportExcel={onExportExcel}
          setIsPopupOpen={setIsPopupOpen}
        />
      )}
    </div>
  );
}

function SelectExportFormat({ onExportPDF, onExportExcel, setIsPopupOpen }) {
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
        .export-popup {
          animation: grow 0.3s ease-out;
        }
      `}</style>
      
      <div
        className="fixed bg-transparent top-0 left-0 w-full h-full z-[1001]"
        onClick={() => setIsPopupOpen(false)}
      ></div>
      <div className="export-popup absolute z-[1002] w-40 top-14 rounded-3xl border border-gray-300 p-2 py-4 flex flex-col gap-2 bg-white shadow-lg">
        <h1 className="font-bold text-gray-500 text-center px-2">
          Choisissez le format d'export
        </h1>
        <button
          onClick={() => {
            onExportPDF();
            setIsPopupOpen(false);
          }}
          className="w-full text-gray-500 bg-gray-100 hover:bg-gray-200 transition-all duration-150 cursor-pointer rounded-3xl px-6 py-1"
        >
          PDF
        </button>
        <button
          onClick={() => {
            onExportExcel();
            setIsPopupOpen(false);
          }}
          className="w-full text-gray-500 bg-gray-100 hover:bg-gray-200 transition-all duration-150 cursor-pointer rounded-3xl px-6 py-1"
        >
          Excel
        </button>
      </div>
    </>
  );
}
