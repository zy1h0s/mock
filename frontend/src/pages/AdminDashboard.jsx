import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { interviewAPI, transcriptAPI } from '../services/api';
import { useWebSocket } from '../hooks/useWebSocket';
import { useWebRTC } from '../hooks/useWebRTC';
import { VideoCall } from '../components/VideoCall';
import { AdminControls } from '../components/AdminControls';
import { TranscriptPanel } from '../components/TranscriptPanel';
import { Timer } from '../components/Timer';

export function AdminDashboard() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(!sessionId);

  const { isConnected, messages, sendMessage } = useWebSocket(sessionId, 'admin');
  const { localStream, remoteStream } = useWebRTC(sessionId, 'admin', sendMessage, messages);

  useEffect(() => {
    if (sessionId) {
      loadSession();
      loadTranscript();
    }
  }, [sessionId]);

  useEffect(() => {
    messages.forEach((msg) => {
      if (msg.type === 'transcript_update') {
        setTranscript((prev) => [...prev, msg.entry]);
      } else if (msg.type === 'session_started') {
        setSession((prev) => ({ ...prev, status: 'active', started_at: msg.started_at }));
      } else if (msg.type === 'session_paused') {
        setSession((prev) => ({ ...prev, status: 'paused' }));
      } else if (msg.type === 'session_resumed') {
        setSession((prev) => ({ ...prev, status: 'active' }));
      } else if (msg.type === 'session_ended') {
        setSession((prev) => ({ ...prev, status: 'completed', ended_at: msg.ended_at }));
        navigate(`/feedback/${sessionId}`);
      }
    });
  }, [messages]);

  const loadSession = async () => {
    try {
      const response = await interviewAPI.get(sessionId);
      setSession(response.data);
    } catch (error) {
      console.error('Error loading session:', error);
    }
  };

  const loadTranscript = async () => {
    try {
      const response = await transcriptAPI.get(sessionId);
      setTranscript(response.data);
    } catch (error) {
      console.error('Error loading transcript:', error);
    }
  };

  const handleCreateInterview = async (type, duration) => {
    try {
      const response = await interviewAPI.create(type, duration);
      navigate(`/admin/${response.data.session_id}`);
      setShowCreateModal(false);
    } catch (error) {
      console.error('Error creating interview:', error);
    }
  };

  const handleSpeak = (text) => {
    sendMessage({
      type: 'admin_question',
      text,
      timestamp: new Date().toISOString(),
    });

    const entry = {
      speaker: 'Interviewer',
      text,
      timestamp: new Date().toISOString(),
    };

    setTranscript((prev) => [...prev, entry]);
    transcriptAPI.addEntry(sessionId, 'Interviewer', text);
  };

  const handleStart = async () => {
    try {
      await interviewAPI.start(sessionId);
    } catch (error) {
      console.error('Error starting interview:', error);
    }
  };

  const handlePause = async () => {
    try {
      await interviewAPI.pause(sessionId);
    } catch (error) {
      console.error('Error pausing interview:', error);
    }
  };

  const handleResume = async () => {
    try {
      await interviewAPI.resume(sessionId);
    } catch (error) {
      console.error('Error resuming interview:', error);
    }
  };

  const handleEnd = async () => {
    try {
      await interviewAPI.end(sessionId);
    } catch (error) {
      console.error('Error ending interview:', error);
    }
  };

  if (showCreateModal) {
    return <CreateInterviewModal onCreate={handleCreateInterview} />;
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-4">
      <div className="max-w-7xl mx-auto">
        <div className="mb-4 flex justify-between items-center border-b border-border pb-4">
          <div>
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
            <p className="text-secondary">Room Code: {session.room_code}</p>
            <p className="text-sm text-secondary">
              Candidate: {session.candidate_name || 'Waiting...'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-black' : 'bg-disabled'}`}></div>
            <Timer startTime={session.started_at} isRunning={session.status === 'active'} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-4">
          <div className="col-span-2">
            <div className="grid grid-cols-2 gap-4">
              <VideoCall stream={remoteStream} label="Candidate" size="large" />
              <VideoCall stream={localStream} label="You" size="medium" isMuted />
            </div>
          </div>
          <div className="h-96">
            <TranscriptPanel entries={transcript} />
          </div>
        </div>

        <AdminControls
          onSpeak={handleSpeak}
          onStart={handleStart}
          onPause={handlePause}
          onResume={handleResume}
          onEnd={handleEnd}
          status={session.status}
        />
      </div>
    </div>
  );
}

function CreateInterviewModal({ onCreate }) {
  const [type, setType] = useState('Technical');
  const [duration, setDuration] = useState(60);

  const types = ['Technical', 'Behavioral', 'HR', 'System Design', 'Custom'];

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-lg p-8 border border-border">
        <h2 className="text-2xl font-bold mb-6">Create New Interview</h2>

        <div className="mb-4">
          <label className="block font-bold mb-2">Interview Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full p-3 border border-border focus:outline-none focus:ring-2 focus:ring-black"
          >
            {types.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-6">
          <label className="block font-bold mb-2">Duration (minutes)</label>
          <select
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="w-full p-3 border border-border focus:outline-none focus:ring-2 focus:ring-black"
          >
            <option value={30}>30 minutes</option>
            <option value={45}>45 minutes</option>
            <option value={60}>60 minutes</option>
          </select>
        </div>

        <button
          onClick={() => onCreate(type, duration)}
          className="w-full py-3 bg-black text-white font-medium"
        >
          Create Interview
        </button>
      </div>
    </div>
  );
}
