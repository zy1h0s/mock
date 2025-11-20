import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/Login';
import { AdminDashboard } from './pages/AdminDashboard';
import { CandidateRoom } from './pages/CandidateRoom';
import { FeedbackReport } from './pages/FeedbackReport';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/:sessionId" element={<AdminDashboard />} />
        <Route path="/join" element={<CandidateRoom />} />
        <Route path="/feedback/:sessionId" element={<FeedbackReport />} />
        <Route path="/interview-complete" element={<InterviewComplete />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

function InterviewComplete() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="text-center p-8 border border-border">
        <h1 className="text-3xl font-bold mb-4">Interview Complete</h1>
        <p className="text-secondary mb-6">
          Thank you for participating in this mock interview.
        </p>
        <p className="text-sm">
          Your interviewer will share feedback with you shortly.
        </p>
      </div>
    </div>
  );
}

export default App;
