import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { feedbackAPI, transcriptAPI } from '../services/api';

export function FeedbackReport() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [feedback, setFeedback] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    loadFeedback();
    loadTranscript();
  }, [sessionId]);

  const loadFeedback = async () => {
    try {
      const response = await feedbackAPI.get(sessionId);
      setFeedback(response.data);
    } catch (error) {
      console.log('No feedback found, needs generation');
    } finally {
      setLoading(false);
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

  const handleGenerateFeedback = async () => {
    setGenerating(true);
    try {
      const response = await feedbackAPI.generate(sessionId);
      setFeedback(response.data);
    } catch (error) {
      console.error('Error generating feedback:', error);
    } finally {
      setGenerating(false);
    }
  };

  const downloadTranscript = () => {
    const text = transcript
      .map(
        (entry) =>
          `[${new Date(entry.timestamp).toLocaleTimeString()}] ${entry.speaker}: ${entry.text}`
      )
      .join('\n');

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transcript-${sessionId}.txt`;
    a.click();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading feedback...</div>
      </div>
    );
  }

  if (!feedback) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-full max-w-2xl p-8 border border-border text-center">
          <h2 className="text-2xl font-bold mb-4">Generate Interview Feedback</h2>
          <p className="mb-6 text-secondary">
            Click below to generate AI-powered feedback for this interview
          </p>
          <button
            onClick={handleGenerateFeedback}
            disabled={generating}
            className="px-8 py-3 bg-black text-white font-medium disabled:bg-disabled"
          >
            {generating ? 'Generating Feedback...' : 'Generate Feedback'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold mb-2">Interview Feedback Report</h1>
            <p className="text-secondary">Session: {sessionId}</p>
          </div>
          <button
            onClick={() => navigate('/admin')}
            className="px-4 py-2 border border-border hover:bg-hover"
          >
            Back to Dashboard
          </button>
        </div>

        <div className="mb-8 p-8 border border-border">
          <h2 className="text-xl font-bold mb-4">Overall Score</h2>
          <div className="flex items-center gap-6">
            <div className="text-6xl font-bold">{feedback.overall_score}</div>
            <div className="flex-1">
              <div className="h-8 bg-hover border border-border relative">
                <div
                  className="h-full bg-black"
                  style={{ width: `${feedback.overall_score}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-8 p-8 border border-border">
          <h2 className="text-xl font-bold mb-4">Dimension Scores</h2>
          <div className="space-y-4">
            {Object.entries(feedback.dimension_scores).map(([dimension, score]) => (
              <div key={dimension}>
                <div className="flex justify-between mb-2">
                  <span className="font-medium capitalize">
                    {dimension.replace('_', ' ')}
                  </span>
                  <span className="font-bold">{score}</span>
                </div>
                <div className="h-4 bg-hover border border-border relative">
                  <div
                    className="h-full bg-black"
                    style={{ width: `${score}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-8 p-8 border border-border">
          <h2 className="text-xl font-bold mb-4">Strengths</h2>
          <ul className="space-y-2">
            {feedback.strengths.map((strength, index) => (
              <li key={index} className="flex gap-3">
                <span className="font-bold">+</span>
                <span>{strength}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mb-8 p-8 border border-border">
          <h2 className="text-xl font-bold mb-4">Areas for Improvement</h2>
          <ul className="space-y-2">
            {feedback.improvements.map((improvement, index) => (
              <li key={index} className="flex gap-3">
                <span className="font-bold">-</span>
                <span>{improvement}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mb-8 p-8 border border-border">
          <h2 className="text-xl font-bold mb-4">Detailed Feedback</h2>
          <p className="leading-relaxed">{feedback.detailed_feedback}</p>
        </div>

        {feedback.recommendations && feedback.recommendations.length > 0 && (
          <div className="mb-8 p-8 border border-border">
            <h2 className="text-xl font-bold mb-4">Recommendations</h2>
            <ul className="space-y-2">
              {feedback.recommendations.map((recommendation, index) => (
                <li key={index} className="flex gap-3">
                  <span className="font-bold">{index + 1}.</span>
                  <span>{recommendation}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex gap-4">
          <button
            onClick={() => setShowTranscript(!showTranscript)}
            className="px-6 py-3 border border-border font-medium hover:bg-hover"
          >
            {showTranscript ? 'Hide' : 'View'} Transcript
          </button>
          <button
            onClick={downloadTranscript}
            className="px-6 py-3 bg-black text-white font-medium"
          >
            Download Transcript
          </button>
        </div>

        {showTranscript && (
          <div className="mt-8 p-8 border border-border">
            <h2 className="text-xl font-bold mb-4">Full Transcript</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {transcript.map((entry, index) => (
                <div key={index} className="text-sm">
                  <span className="text-disabled font-mono">
                    [{new Date(entry.timestamp).toLocaleTimeString()}]
                  </span>{' '}
                  <span className="font-bold">{entry.speaker}:</span>{' '}
                  <span>{entry.text}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
