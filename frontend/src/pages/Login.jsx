import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = isRegister
        ? await authAPI.register(email, password)
        : await authAPI.login(email, password);

      localStorage.setItem('token', response.data.access_token);
      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <div className="w-full max-w-md p-8 border border-border">
        <h1 className="text-3xl font-bold mb-6 text-center">
          Mock Interview System
        </h1>
        <h2 className="text-xl font-bold mb-6">
          {isRegister ? 'Register' : 'Admin Login'}
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block font-medium mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 border border-border focus:outline-none focus:ring-2 focus:ring-black"
              required
            />
          </div>

          <div className="mb-6">
            <label className="block font-medium mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
            disabled={loading}
            className="w-full py-3 bg-black text-white font-medium disabled:bg-disabled"
          >
            {loading ? 'Processing...' : isRegister ? 'Register' : 'Login'}
          </button>
        </form>

        <button
          onClick={() => {
            setIsRegister(!isRegister);
            setError('');
          }}
          className="w-full mt-4 py-2 border border-border font-medium hover:bg-hover"
        >
          {isRegister ? 'Already have an account? Login' : 'Need an account? Register'}
        </button>

        <div className="mt-6 pt-6 border-t border-border text-center">
          <p className="text-sm text-secondary mb-2">Candidate?</p>
          <button
            onClick={() => navigate('/join')}
            className="text-sm underline hover:no-underline"
          >
            Join with room code
          </button>
        </div>
      </div>
    </div>
  );
}
