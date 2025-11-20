import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { interviewAPI, transcriptAPI } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';
import { useWebRTC } from '../hooks/useWebRTC';
import { useTTS } from '../hooks/useTTS';
import { VideoCall } from '../components/VideoCall';
import { AIAvatar } from '../components/AIAvatar';
import { Timer } from '../components/Timer';

export function CandidateRoom() {
  const navigate = useNavigate();
  const [step, setStep] = useState('join');
  const [roomCode, setRoomCode] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [session, setSession] = useState(null);
  const [error, setError] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  const { isConnected, messages, sendMessage } = useWebSocket(sessionId, 'candidate');
  const { localStream, remoteStream, toggleAudio, toggleVideo } = useWebRTC(
    sessionId,
    'candidate',
    sendMessage,
    messages
  );
  const { speak, isSpeaking } = useTTS();

  useEffect(() => {
    if (sessionId && !isRecording) {
      startSpeechRecognition();
    }
  }, [sessionId]);

  useEffect(() => {
    messages.forEach((msg) => {
      if (msg.type === 'admin_question') {
        speak(msg.text);
      } else if (msg.type === 'session_started') {
        setSession((prev) => ({ ...prev, status: 'active', started_at: msg.started_at }));
      } else if (msg.type === 'session_paused') {
        setSession((prev) => ({ ...prev, status: 'paused' }));
      } else if (msg.type === 'session_resumed') {
        setSession((prev) => ({ ...prev, status: 'active' }));
      } else if (msg.type === 'session_ended') {
        setSession((prev) => ({ ...prev, status: 'completed' }));
        navigate('/interview-complete');
      }
    });
  }, [messages]);

  const startSpeechRecognition = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      console.warn('Speech recognition not supported');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = async (event) => {
      const last = event.results.length - 1;
      const text = event.results[last][0].transcript;

      const entry = {
        speaker: 'Candidate',
        text,
        timestamp: new Date().toISOString(),
      };

      sendMessage({
        type: 'transcript_update',
        entry,
      });

      try {
        await transcriptAPI.addEntry(sessionId, 'Candidate', text);
      } catch (error) {
        console.error('Error saving transcript:', error);
      }
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
    };

    recognition.start();
    setIsRecording(true);

    recognition.onend = () => {
      if (session?.status === 'active') {
        recognition.start();
      }
    };
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const response = await interviewAPI.join(roomCode.toUpperCase(), candidateName);
      setSessionId(response.data.session_id);
      setStep('waiting');

      const sessionData = await interviewAPI.get(response.data.session_id);
      setSession(sessionData.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to join interview');
    }
  };

  if (step === 'join') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-full max-w-md p-8 border border-border">
          <h1 className="text-3xl font-bold mb-6 text-center">
            Join Interview
          </h1>

          <form onSubmit={handleJoin}>
            <div className="mb-4">
              <label className="block font-medium mb-2">Room Code</label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="ABC-123"
                className="w-full p-3 border border-border focus:outline-none focus:ring-2 focus:ring-black uppercase text-center text-2xl font-mono"
                maxLength={7}
                required
              />
            </div>

            <div className="mb-6">
              <label className="block font-medium mb-2">Your Name</label>
              <input
                type="text"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                className="w-full p-3 border border-border focus:outline-none focus:ring-2 focus:ring-black"
                required
              />
            </div>

            {error && (
              <div className="mb-4 p-3 border border-black bg-hover text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-black text-white font-medium"
            >
              Join Interview
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (step === 'waiting' || session?.status === 'waiting') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Waiting for interviewer...</h2>
          <p className="text-secondary mb-4">Room: {roomCode}</p>
          <div className="flex justify-center gap-4">
            <VideoCall stream={localStream} label="You" size="medium" isMuted />
          </div>
          <p className="mt-4 text-sm text-secondary">
            The interview will start shortly
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-4">
      <div className="max-w-6xl mx-auto">
        <div className="mb-4 flex justify-between items-center border-b border-border pb-4">
          <div>
            <h1 className="text-2xl font-bold">Interview in Progress</h1>
            <p className="text-sm text-secondary">
              {session?.status === 'paused' ? 'Interview Paused' : 'Interview Active'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className={`w-3 h-3 rounded-full ${isRecording ? 'bg-black animate-pulse' : 'bg-disabled'}`}></div>
            <Timer startTime={session?.started_at} isRunning={session?.status === 'active'} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="flex flex-col items-center justify-center">
            <AIAvatar isSpeaking={isSpeaking} />
          </div>
          <div className="flex flex-col gap-4">
            <VideoCall stream={remoteStream} label="Interviewer" size="medium" />
            <VideoCall stream={localStream} label="You" size="small" isMuted />
          </div>
        </div>

        <div className="flex justify-center gap-4 p-4 border-t border-border">
          <button
            onClick={toggleAudio}
            className="px-6 py-2 border border-border font-medium hover:bg-hover"
          >
            Toggle Mic
          </button>
          <button
            onClick={toggleVideo}
            className="px-6 py-2 border border-border font-medium hover:bg-hover"
          >
            Toggle Camera
          </button>
        </div>
      </div>
    </div>
  );
}
