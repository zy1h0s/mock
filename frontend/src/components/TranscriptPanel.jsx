import { useEffect, useRef } from 'react';

export function TranscriptPanel({ entries }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries]);

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  return (
    <div className="h-full flex flex-col border border-border bg-white">
      <div className="p-4 border-b border-border">
        <h3 className="font-bold text-lg">Live Transcript</h3>
      </div>
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-3"
      >
        {entries.length === 0 ? (
          <p className="text-disabled text-center py-8">
            Transcript will appear here as the interview progresses
          </p>
        ) : (
          entries.map((entry, index) => (
            <div key={index} className="text-sm">
              <span className="text-disabled font-mono">
                [{formatTime(entry.timestamp)}]
              </span>{' '}
              <span className="font-bold">{entry.speaker}:</span>{' '}
              <span>{entry.text}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
