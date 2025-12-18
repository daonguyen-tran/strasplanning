export function LoadingScreen({ fullScreen = false, background = true }) {
  return (
    <div className={`${fullScreen ? 'w-screen h-screen' : 'w-full h-full'} flex items-center justify-center ${background ? 'bg-black bg-opacity-50' : ''} ${fullScreen ? 'fixed z-[1000000] top-0 left-0' : 'relative'}`}>
      <div className="bg-white p-4 rounded-lg shadow-lg w-fit max-w-fit">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    </div>
  );
}
