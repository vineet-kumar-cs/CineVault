import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Movie from '../component/Movie';
import Sidebar from '../component/Sidebar';

const getSavedWatchlist = () => {
  try {
    return JSON.parse(localStorage.getItem('watchlist') || '[]');
  } catch {
    return [];
  }
};

const Watchlist = () => {
  const navigate = useNavigate();
  const [watchlist, setWatchlist] = useState(getSavedWatchlist);

  const removeFromWatchlist = (imdbID) => {
    const updated = watchlist.filter((m) => m.imdbID !== imdbID);
    localStorage.setItem('watchlist', JSON.stringify(updated));
    setWatchlist(updated);
  };

  return (
    <div className="min-h-screen bg-black text-white flex">
      <Sidebar />

      {/* Main Content */}
      <main className="md:ml-56 flex-1 min-w-0 p-4 sm:p-6 pb-20 md:pb-6">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold">My Watchlist</h1>
          <p className="text-gray-500 text-sm mt-1">
            {watchlist.length > 0
              ? `${watchlist.length} movie${watchlist.length > 1 ? 's' : ''} saved`
              : 'No movies in your watchlist yet'}
          </p>
        </div>

        {watchlist.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-600 text-6xl mb-4">📋</p>
            <h2 className="text-xl font-semibold text-gray-400 mb-2">Your watchlist is empty</h2>
            <p className="text-gray-600 mb-6">Browse movies and add them to your watchlist</p>
            <button
              onClick={() => navigate('/browse')}
              className="px-6 py-2.5 bg-red-600 hover:bg-red-700 rounded-lg font-medium text-sm transition-all active:scale-95"
            >
              Browse Movies →
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-5">
            {watchlist.map((movie) => (
              <div key={movie.imdbID} className="relative group/card">
                <Movie
                  title={movie.Title}
                  year={movie.Year}
                  image={movie.Poster}
                  onClick={() => navigate(`/movie/${movie.imdbID}`)}
                />
                {/* Remove button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFromWatchlist(movie.imdbID);
                  }}
                  className="absolute top-2 right-2 w-7 h-7 bg-black/75 hover:bg-red-600 rounded-full flex items-center justify-center text-white text-xs opacity-100 md:opacity-0 md:group-hover/card:opacity-100 transition-all"
                  title="Remove from watchlist"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Watchlist;
