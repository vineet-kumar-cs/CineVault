import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:1000';

const SignUP = () => {
  const [formV, setFormV] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onChange = (e) => {
    setFormV({ ...formV, [e.target.name]: e.target.value });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formV),
      });

      const data = await response.json();

      if (response.ok) {
        alert('Registration successful!');
        navigate('/login');
      } else {
        alert(data.error || 'Registration failed');
      }
    } catch (error) {
      console.log('form not submit ', error);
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
          <h1 className="text-4xl font-bold text-red-600 tracking-wider">CINEVAULT</h1>
          <p className="text-gray-500 mt-1 text-sm">Create your account</p>
        </div>

        {/* Card */}
        <div className="bg-zinc-900/80 backdrop-blur border border-zinc-800 rounded-2xl p-8 shadow-2xl shadow-red-900/10">
          <h2 className="text-white text-2xl font-semibold mb-6">Sign Up</h2>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <input
              type="text"
              name="name"
              value={formV.name}
              placeholder="Full Name"
              onChange={onChange}
              required
              className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-colors"
            />
            <input
              type="email"
              name="email"
              value={formV.email}
              placeholder="Email"
              onChange={onChange}
              required
              className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-colors"
            />
            <input
              type="password"
              name="password"
              value={formV.password}
              placeholder="Password"
              onChange={onChange}
              required
              className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-red-600 focus:ring-1 focus:ring-red-600 transition-colors"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-semibold rounded-lg transition-all duration-200 active:scale-95 shadow-lg shadow-red-600/25 mt-2"
            >
              {loading ? 'Creating account...' : 'Sign Up'}
            </button>

            <div className="flex items-center gap-3 my-2">
              <div className="flex-1 h-px bg-zinc-700"></div>
              <span className="text-gray-500 text-sm">or</span>
              <div className="flex-1 h-px bg-zinc-700"></div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/login')}
              className="w-full py-3 border border-zinc-700 hover:border-red-600 text-gray-300 hover:text-white font-semibold rounded-lg transition-all duration-200 active:scale-95"
            >
              Already have an account? Login
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SignUP;
