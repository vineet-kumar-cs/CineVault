import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import socket from '../socket';
import { getUser, clearUser } from '../utils/auth';

const Sidebar = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [user, setUserState] = useState(getUser);
  const [onlineCount, setOnlineCount] = useState(0);

  useEffect(() => {
    const handleOnline = (data) => {
      setOnlineCount(data?.count || 0);
    };
    socket.on('users:online', handleOnline);
    return () => {
      socket.off('users:online', handleOnline);
    };
  }, []);

  const handleProfileClick = () => {
    if (getUser()) {
      navigate('/profile');
    } else {
      navigate('/login');
    }
  };

  const handleLogout = () => {
    socket.emit('user:logout');
    clearUser();
    setUserState(null);
    navigate('/login');
  };

  const navItems = [
    { label: 'Home', icon: '🏠', path: '/' },
    { label: 'Browse', icon: '🎬', path: '/browse' },
    { label: 'Watchlist', icon: '📋', path: '/watchlist' },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-56 bg-zinc-950 border-r border-zinc-800 flex-col justify-between p-5 fixed inset-y-0 left-0 z-30">
        <div>
          <h1
            onClick={() => navigate('/')}
            className="text-2xl font-bold text-red-600 tracking-wider mb-10 cursor-pointer"
          >
            CINEVAULT
          </h1>
          <nav className="flex flex-col gap-2">
            {navItems.map((item) => {
              const active = pathname === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-sm transition-all ${
                    active
                      ? 'bg-red-600/10 text-red-500'
                      : 'text-gray-400 hover:bg-zinc-800 hover:text-white'
                  }`}
                >
                  <span>{item.icon}</span> {item.label}
                </button>
              );
            })}
            <button
              onClick={handleProfileClick}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-sm transition-all ${
                pathname === '/profile'
                  ? 'bg-red-600/10 text-red-500'
                  : 'text-gray-400 hover:bg-zinc-800 hover:text-white'
              }`}
            >
              <span>👤</span> Profile
            </button>
          </nav>

          {/* Live Online Status */}
          <div className="mt-6 px-4 py-2.5 bg-zinc-900/70 border border-zinc-800 rounded-lg flex items-center gap-2 text-xs text-gray-400">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            <span>{onlineCount} online now</span>
          </div>
        </div>

        <div className="border-t border-zinc-800 pt-4">
          {user ? (
            <div className="flex flex-col gap-2">
              <div
                onClick={() => navigate('/profile')}
                className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-zinc-900 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {user.name?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{user.name}</p>
                  <p className="text-xs text-gray-500 truncate">{user.email}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full py-2 border border-zinc-700 text-gray-300 hover:border-red-600 hover:text-red-500 rounded-lg text-xs font-medium transition-all"
              >
                Logout
              </button>
            </div>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="w-full py-2.5 border border-red-600 text-red-500 hover:bg-red-600 hover:text-white rounded-lg text-sm font-medium transition-all"
            >
              Login
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-zinc-950/95 backdrop-blur border-t border-zinc-800 flex items-center justify-around py-2 px-2 z-30">
        {navItems.map((item) => {
          const active = pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                active ? 'text-red-500' : 'text-gray-400'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
        <button
          onClick={handleProfileClick}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-xs font-medium transition-all ${
            pathname === '/profile' ? 'text-red-500' : 'text-gray-400'
          }`}
        >
          <span className="text-base">👤</span>
          <span>{user ? 'Profile' : 'Login'}</span>
        </button>
      </nav>
    </>
  );
};

export default Sidebar;
