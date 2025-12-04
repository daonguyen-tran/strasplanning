import { useState } from "react";

export default function ExportPDFExcelButton({ onExportPDF, onExportExcel }) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPopupOpen, setIsPopupOpen] = useState(false);

  return (
    <div className="flex flex-col gap-2 items-end">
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
        @keyframes shrink {
          from {
            opacity: 1;
            transform: scale(1) translateX(0);
          }
          to {
            opacity: 0;
            transform: scale(0.8) translateX(10px);
          }
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes fadeOut {
          from {
            opacity: 1;
          }
          to {
            opacity: 0;
          }
        }
        .export-button {
          animation: grow 0.3s ease-out;
          overflow: hidden;
        }
        .export-popup {
          animation: grow 0.3s ease-out;
        }
        .export-overlay {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>

      <button
        onClick={() => setIsPopupOpen(true)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`export-button transition-all duration-300 ${
          isHovered || isPopupOpen ? "w-28" : "w-10"
        } px-2 py-2 border border-gray-300 rounded-3xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white flex items-center justify-center h-10 text-gray-500`}
      >
        <svg
          className="w-5 h-5"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M16.9498 5.96781L15.5356 7.38203L13 4.84646V17.0421H11V4.84653L8.46451 7.38203L7.05029 5.96781L12 1.01807L16.9498 5.96781Z"
            fill="currentColor"
          />
          <path
            d="M5 20.9819V10.9819H9V8.98193H3V22.9819H21V8.98193H15V10.9819H19V20.9819H5Z"
            fill="currentColor"
          />
        </svg>
        {(isHovered || isPopupOpen) && (
          <span className="text-sm ml-2 whitespace-nowrap">Exporter</span>
        )}
      </button>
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
      <div
        className="export-overlay fixed bg-transparent top-0 left-0 w-full h-full z-[1001] "
        onClick={() => setIsPopupOpen(false)}
      ></div>
      <div className="export-popup absolute z-[1002] w-40 top-14 rounded-3xl border border-gray-300 p-2 py-4 flex flex-col gap-2 bg-white">
        <h1 className="font-bold text-gray-500">
          Choisissez le format d'export
        </h1>
        <button
          onClick={onExportPDF}
          className="w-full text-gray-500 bg-gray-100 hover:bg-gray-200 transition-all duration-150 cursor-pointer rounded-3xl px-6 py-1"
        >
          PDF
        </button>
        <button
          onClick={onExportExcel}
          className="w-full text-gray-500 bg-gray-100 hover:bg-gray-200 transition-all duration-150 cursor-pointer rounded-3xl px-6 py-1"
        >
          Excel
        </button>
      </div>
    </>
  );
}
