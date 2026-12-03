import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import socket from '../socket';
import { setUser } from '../utils/auth';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:1000';

const Login = () => {
  const [LoginV, setLoginV] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onChange = (e) => {
    setLoginV({ ...LoginV, [e.target.name]: e.target.value });
  };

  const onEnter = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(LoginV),
      });

      const data = await response.json();

      if (response.ok) {
        setUser(data.value);
        socket.emit('user:login', data.value);
        navigate('/profile');
      } else {
        alert(data.error || 'Login failed');
      }
    } catch (error) {
      console.log('Login error:', error);
      alert('Server not responding');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-black flex items-center justify-center px-4 overflow-hidden">
      {/* Background glow effect */}
      <div className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-red-600/20 rounded-full blur-3xl"></div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1
            onClick={() => navigate('/')}
            className="text-4xl font-bold text-red-600 tracking-wider cursor-pointer"
          >
            CINEVAULT
          </h1>
          <p className="text-gray-500 mt-1 text-sm">Welcome back</p>
        </div>

        {/* Card */}
        <div className="bg-zinc-900/80 backdrop-blur border border-zinc-800 rounded-2xl p-8 shadow-2xl shadow-red-900/10">
          <h2 className="text-white text-2xl font-semibold mb-6">Login</h2>

          <form onSubmit={onEnter} className="flex flex-col gap-4">
            <input
              type="email"
              name="email"
              onChange={onChange}
              value={LoginV.email}
              placeholder="Email"
              required
              className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-colors"
            />
            <input
              type="password"
              name="password"
              onChange={onChange}
              value={LoginV.password}
              placeholder="Password"
              required
              className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-colors"
            />

            <button
              type="button"
              className="text-right text-red-500 text-sm hover:text-red-400 transition-colors"
            >
              Forgot password?
            </button>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold rounded-lg transition-all duration-200 active:scale-95 shadow-lg shadow-red-600/25"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>

            <div className="flex items-center gap-3 my-2">
              <div className="flex-1 h-px bg-zinc-700"></div>
              <span className="text-gray-500 text-sm">or</span>
              <div className="flex-1 h-px bg-zinc-700"></div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="w-full py-3 border border-zinc-700 hover:border-red-600 text-gray-300 hover:text-white font-semibold rounded-lg transition-all duration-200 active:scale-95"
            >
              Create Account
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
