export function AIAvatar({ isSpeaking }) {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-white border border-border">
      <div className="relative w-48 h-48 mb-4">
        <div
          className={`absolute inset-0 rounded-full border-4 border-black transition-all ${
            isSpeaking ? 'animate-pulse scale-110' : 'scale-100'
          }`}
        ></div>
        <div className="absolute inset-4 rounded-full bg-black flex items-center justify-center">
          <span className="text-white text-6xl font-bold">AI</span>
        </div>
      </div>
      <div className="text-center">
        <h3 className="text-xl font-bold mb-2">AI Interviewer</h3>
        {isSpeaking && (
          <div className="flex gap-1 justify-center">
            <div className="w-1 h-4 bg-black animate-pulse"></div>
            <div className="w-1 h-6 bg-black animate-pulse delay-75"></div>
            <div className="w-1 h-4 bg-black animate-pulse delay-150"></div>
          </div>
        )}
      </div>
    </div>
  );
}
