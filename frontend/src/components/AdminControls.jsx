import { useState } from 'react';

export function AdminControls({
  onSpeak,
  onStart,
  onPause,
  onResume,
  onEnd,
  status
}) {
  const [questionText, setQuestionText] = useState('');
  const [notes, setNotes] = useState('');

  const handleSpeak = () => {
    if (questionText.trim()) {
      onSpeak(questionText);
    }
  };

  const quickResponses = [
    'Please elaborate on that.',
    'Can you explain that in more detail?',
    'Good answer, thank you.',
    'Tell me more about that.',
  ];

  const handleQuickResponse = (text) => {
    setQuestionText(text);
  };

  return (
    <div className="bg-white border border-border p-6">
      <div className="mb-4">
        <label className="block font-bold mb-2">Question / Response</label>
        <textarea
          value={questionText}
          onChange={(e) => setQuestionText(e.target.value)}
          className="w-full h-32 p-3 border border-border focus:outline-none focus:ring-2 focus:ring-black"
          placeholder="Type your question here..."
        />
        <div className="flex gap-2 mt-2">
          <button
            onClick={handleSpeak}
            disabled={!questionText.trim() || status !== 'active'}
            className="px-6 py-2 bg-black text-white font-medium disabled:bg-disabled disabled:cursor-not-allowed"
          >
            Speak
          </button>
          <button
            onClick={() => setQuestionText('')}
            className="px-4 py-2 border border-border font-medium hover:bg-hover"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="mb-4">
        <label className="block font-bold mb-2">Quick Responses</label>
        <div className="flex flex-wrap gap-2">
          {quickResponses.map((response, index) => (
            <button
              key={index}
              onClick={() => handleQuickResponse(response)}
              className="px-3 py-1 border border-border text-sm hover:bg-hover"
            >
              {response}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <label className="block font-bold mb-2">Private Notes</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full h-24 p-3 border border-border focus:outline-none focus:ring-2 focus:ring-black"
          placeholder="Your private notes (not visible to candidate)..."
        />
      </div>

      <div className="flex gap-2">
        {status === 'waiting' && (
          <button
            onClick={onStart}
            className="px-6 py-2 bg-black text-white font-medium"
          >
            Start Interview
          </button>
        )}
        {status === 'active' && (
          <>
            <button
              onClick={onPause}
              className="px-6 py-2 border border-border font-medium hover:bg-hover"
            >
              Pause
            </button>
            <button
              onClick={onEnd}
              className="px-6 py-2 bg-black text-white font-medium"
            >
              End Interview
            </button>
          </>
        )}
        {status === 'paused' && (
          <>
            <button
              onClick={onResume}
              className="px-6 py-2 bg-black text-white font-medium"
            >
              Resume
            </button>
            <button
              onClick={onEnd}
              className="px-6 py-2 border border-border font-medium hover:bg-hover"
            >
              End Interview
            </button>
          </>
        )}
      </div>
    </div>
  );
}
