import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import Home from './page/Home';
import Login from './page/Login';
import SignUP from './page/SignUP';
import Browse from './page/Browse';
import Watchlist from './page/Watchlist';
import MovieDetail from './page/MovieDetail';
import Profile from './page/Profile';
import socket from './socket';
import { getUser, setUser } from './utils/auth';

const App = () => {
  useEffect(() => {
    const emitCurrentUser = () => {
      const user = getUser();
      if (user) {
        socket.emit('user:login', user);
      }
    };

    if (socket.connected) {
      emitCurrentUser();
    }
    socket.on('connect', emitCurrentUser);

    socket.on('profile:synced', (updatedUser) => {
      const current = getUser();
      if (current && current.email === updatedUser.email) {
        setUser(updatedUser);
      }
    });

    return () => {
      socket.off('connect', emitCurrentUser);
      socket.off('profile:synced');
    };
  }, []);

  return (
    <div>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<SignUP />} />
        <Route path="/browse" element={<Browse />} />
        <Route path="/watchlist" element={<Watchlist />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/movie/:id" element={<MovieDetail />} />
      </Routes>
    </div>
  );
};

export default App;
