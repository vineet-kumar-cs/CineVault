import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import Movie from '../component/Movie';
import socket from '../socket';
import { getUser, setUser, clearUser } from '../utils/auth';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:1000';

const getSavedWatchlist = () => {
  try {
    return JSON.parse(localStorage.getItem('watchlist') || '[]');
  } catch {
    return [];
  }
};

const Profile = () => {
  const navigate = useNavigate();
  const [user, setUserState] = useState(getUser);
  const [watchlist] = useState(getSavedWatchlist);
  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [liveNotice, setLiveNotice] = useState('');

  useEffect(() => {
    const handleOnline = (data) => {
      setOnlineUsers(data?.users || []);
    };

    const handleActivity = (activity) => {
      if (activity?.type === 'login') {
        setLiveNotice(`${activity.name} (${activity.email}) just logged in`);
        setTimeout(() => setLiveNotice(''), 5000);
      }
    };

    const handleSynced = (updatedUser) => {
      setUserState(updatedUser);
      setNewName(updatedUser.name);
    };

    socket.on('users:online', handleOnline);
    socket.on('user:activity', handleActivity);
    socket.on('profile:synced', handleSynced);

    return () => {
      socket.off('users:online', handleOnline);
      socket.off('user:activity', handleActivity);
      socket.off('profile:synced', handleSynced);
    };
  }, []);

  // Redirect to login if not logged in
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = () => {
    socket.emit('user:logout');
    clearUser();
    navigate('/login');
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_URL}/user/${user._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.value);
        setUserState(data.value);
        socket.emit('profile:updated', data.value);
        setEditing(false);
      } else {
        alert(data.error || 'Failed to update profile');
      }
    } catch {
      alert('Server not responding');
    } finally {
      setSaving(false);
    }
  };

  const joinedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      })
    : 'Member';

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Top Bar */}
      <div className="p-5 flex items-center justify-between max-w-4xl mx-auto">
        <button
          onClick={() => navigate('/')}
          className="text-gray-400 hover:text-white text-sm flex items-center gap-2 transition-colors"
        >
          ← Home
        </button>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/login')}
            className="px-4 py-2 border border-zinc-700 hover:border-red-600 text-gray-300 hover:text-white rounded-lg text-xs font-medium transition-all"
          >
            Switch Account
          </button>
          <button
            onClick={handleLogout}
            className="px-4 py-2 bg-red-600/20 hover:bg-red-600 text-red-500 hover:text-white rounded-lg text-xs font-medium transition-all"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 pb-12">
        {/* Live Socket.IO Toast */}
        {liveNotice && (
          <div className="mb-4 px-4 py-3 bg-zinc-900 border border-red-600/50 rounded-xl text-sm text-gray-200 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            <span>{liveNotice}</span>
          </div>
        )}

        {/* Profile Header */}
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 sm:p-8 mb-8">
          <div className="flex flex-wrap items-center gap-6">
            {/* Avatar */}
            <div className="relative w-20 h-20 rounded-full bg-red-600 flex items-center justify-center text-3xl font-bold shadow-lg shadow-red-600/25 flex-shrink-0">
              {user.name?.[0]?.toUpperCase() || 'U'}
              <span
                className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-green-500 border-2 border-zinc-900"
                title="Online"
              ></span>
            </div>
            <div className="flex-1 min-w-0">
              {editing ? (
                <form onSubmit={handleSaveName} className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="px-3 py-1.5 bg-zinc-800 border border-zinc-700 rounded-lg text-white text-lg font-bold focus:outline-none focus:border-red-600"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-1.5 bg-red-600 hover:bg-red-700 rounded-lg text-xs font-medium"
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(false);
                      setNewName(user.name);
                    }}
                    className="px-3 py-1.5 border border-zinc-700 rounded-lg text-xs text-gray-400 hover:text-white"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <>
                  <h1 className="text-2xl font-bold truncate">{user.name}</h1>
                  <p className="text-gray-400 text-sm truncate">{user.email}</p>
                  <p className="text-gray-600 text-xs mt-1">Joined {joinedDate}</p>
                </>
              )}
            </div>
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                className="px-5 py-2.5 border border-zinc-700 hover:border-red-600 text-gray-300 hover:text-white rounded-lg text-sm font-medium transition-all active:scale-95"
              >
                Edit Profile
              </button>
            )}
          </div>

          {/* Stats */}
          <div className="flex gap-8 mt-6 pt-6 border-t border-zinc-800">
            <div className="text-center">
              <p className="text-2xl font-bold text-red-500">{watchlist.length}</p>
              <p className="text-gray-500 text-xs mt-1">Watchlist</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-green-500">{onlineUsers.length || 1}</p>
              <p className="text-gray-500 text-xs mt-1">Online Users</p>
            </div>
          </div>
        </div>

        {/* Live Online Users (Socket.IO) */}
        {onlineUsers.length > 0 && (
          <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-5 mb-8">
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Active Sessions
            </h2>
            <div className="flex flex-wrap gap-3">
              {onlineUsers.map((u) => (
                <div
                  key={u.email}
                  className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-full text-xs"
                >
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  <span className="text-white font-medium">{u.name}</span>
                  <span className="text-gray-500">({u.email})</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Watchlist Preview */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold">My Watchlist</h2>
            {watchlist.length > 0 && (
              <button
                onClick={() => navigate('/watchlist')}
                className="text-red-500 hover:text-red-400 text-sm font-medium transition-colors"
              >
                View All →
              </button>
            )}
          </div>

          {watchlist.length === 0 ? (
            <div className="text-center py-12 bg-zinc-900/30 border border-zinc-800 rounded-xl">
              <p className="text-gray-600 text-4xl mb-3">🎬</p>
              <p className="text-gray-500">No movies in watchlist yet</p>
              <button
                onClick={() => navigate('/browse')}
                className="mt-4 px-5 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-medium transition-all active:scale-95"
              >
                Browse Movies
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-5">
              {watchlist.slice(0, 6).map((movie) => (
                <Movie
                  key={movie.imdbID}
                  title={movie.Title}
                  year={movie.Year}
                  image={movie.Poster}
                  onClick={() => navigate(`/movie/${movie.imdbID}`)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
