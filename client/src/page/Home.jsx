import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Movie from '../component/Movie';
import Sidebar from '../component/Sidebar';
import { getUser } from '../utils/auth';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:1000';

const Home = () => {
  const navigate = useNavigate();
  const [featured, setFeatured] = useState([]);
  const [heroIndex, setHeroIndex] = useState(0);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const user = getUser();

  useEffect(() => {
    const fetchHome = async () => {
      try {
        const res = await fetch(`${API_URL}/api/home`);
        const data = await res.json();
        if (res.ok) {
          setFeatured(data.featured || []);
          setSections(data.sections || []);
        }
      } catch (error) {
        console.log('Failed to fetch home data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHome();
  }, []);

  // Auto-rotate hero banner every 6 seconds
  useEffect(() => {
    if (featured.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % featured.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [featured.length]);

  const handleProfileClick = () => {
    if (user) {
      navigate('/profile');
    } else {
      navigate('/login');
    }
  };

  const currentHero = featured[heroIndex];
  const heroGenres = currentHero?.Genre ? currentHero.Genre.split(', ') : [];

  return (
    <div className="min-h-screen bg-black text-white flex">
      <Sidebar />

      {/* Main Content */}
      <main className="md:ml-56 flex-1 min-w-0 p-4 sm:p-6 pb-20 md:pb-8">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-6 gap-3">
          <div className="relative w-full max-w-md">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search movies..."
              className="w-full pl-4 pr-10 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-red-600 transition-colors text-sm"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && search.trim()) {
                  navigate(`/browse?q=${encodeURIComponent(search.trim())}`);
                }
              }}
            />
            <button
              type="button"
              onClick={() => {
                if (search.trim()) {
                  navigate(`/browse?q=${encodeURIComponent(search.trim())}`);
                }
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
            >
              🔍
            </button>
          </div>
          <button
            onClick={handleProfileClick}
            title={user ? `${user.name} (Profile)` : 'Login'}
            className="w-10 h-10 flex-shrink-0 rounded-full bg-red-600 flex items-center justify-center text-white font-bold text-sm hover:bg-red-700 transition-colors"
          >
            {user?.name?.[0]?.toUpperCase() || '👤'}
          </button>
        </div>

        {/* Big Featured Trending Movie Hero */}
        {loading ? (
          <div className="w-full h-80 sm:h-96 bg-zinc-900 rounded-2xl animate-pulse mb-10 border border-zinc-800"></div>
        ) : currentHero ? (
          <div className="relative rounded-2xl overflow-hidden border border-zinc-800 mb-10 bg-zinc-950 min-h-[340px] sm:min-h-[400px] flex items-end">
            {/* Background backdrop */}
            {(currentHero.Backdrop || currentHero.Poster) &&
              currentHero.Poster !== 'N/A' && (
                <img
                  src={
                    currentHero.Backdrop && currentHero.Backdrop !== 'N/A'
                      ? currentHero.Backdrop
                      : currentHero.Poster
                  }
                  alt={currentHero.Title}
                  className="absolute inset-0 w-full h-full object-cover opacity-45 scale-105"
                />
              )}
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-black/40"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/40"></div>

            {/* Hero Content */}
            <div className="relative z-10 w-full p-6 sm:p-10 flex flex-col sm:flex-row items-start sm:items-end gap-6">
              {currentHero.Poster && currentHero.Poster !== 'N/A' && (
                <img
                  src={currentHero.Poster}
                  alt={currentHero.Title}
                  className="hidden sm:block w-40 md:w-48 rounded-xl shadow-2xl shadow-red-900/30 border border-zinc-700 flex-shrink-0"
                />
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-3 py-1 bg-red-600 text-white text-xs font-bold uppercase tracking-wider rounded-full">
                    🔥 # {heroIndex + 1} Trending
                  </span>
                  {currentHero.imdbRating && currentHero.imdbRating !== 'N/A' && (
                    <span className="px-2.5 py-1 bg-zinc-900/90 border border-zinc-700 text-yellow-400 text-xs font-semibold rounded-full">
                      ⭐ {currentHero.imdbRating}
                    </span>
                  )}
                  <span className="text-gray-400 text-xs">
                    {currentHero.Year} • {currentHero.Runtime}
                  </span>
                </div>

                <h2 className="text-3xl sm:text-5xl font-extrabold mb-3 tracking-tight">
                  {currentHero.Title}
                </h2>

                <div className="flex flex-wrap gap-2 mb-4">
                  {heroGenres.map((g) => (
                    <span
                      key={g}
                      className="px-2.5 py-0.5 bg-white/10 text-gray-200 rounded-md text-xs font-medium"
                    >
                      {g}
                    </span>
                  ))}
                </div>

                {currentHero.Plot && currentHero.Plot !== 'N/A' && (
                  <p className="text-gray-300 text-sm sm:text-base max-w-2xl line-clamp-3 mb-6">
                    {currentHero.Plot}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => navigate(`/movie/${currentHero.imdbID}`)}
                    className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold text-sm transition-all active:scale-95 shadow-lg shadow-red-600/30"
                  >
                    ▶ View & Watch
                  </button>
                  <button
                    onClick={() => navigate('/browse')}
                    className="px-5 py-2.5 bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-700 text-gray-200 rounded-lg font-medium text-sm transition-all"
                  >
                    Explore 100+ Movies →
                  </button>
                </div>
              </div>
            </div>

            {/* Hero Slider Dots */}
            {featured.length > 1 && (
              <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5 bg-black/50 backdrop-blur px-3 py-1.5 rounded-full border border-zinc-800">
                {featured.map((f, idx) => (
                  <button
                    key={f.imdbID}
                    onClick={() => setHeroIndex(idx)}
                    aria-label={`Show ${f.Title}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === heroIndex ? 'w-6 bg-red-600' : 'w-2 bg-zinc-600 hover:bg-zinc-400'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : null}

        {/* Multiple Genre Sections */}
        {loading ? (
          <div className="flex flex-col gap-10">
            {[...Array(3)].map((_, rowIdx) => (
              <div key={rowIdx}>
                <div className="h-6 w-40 bg-zinc-800 rounded animate-pulse mb-4"></div>
                <div className="flex gap-4 overflow-x-auto pb-4">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="w-40 sm:w-44 flex-shrink-0">
                      <div className="w-full h-56 sm:h-60 bg-zinc-800 rounded-lg animate-pulse"></div>
                      <div className="mt-2 h-4 bg-zinc-800 rounded animate-pulse w-3/4"></div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {sections.map((section) => (
              <section key={section.title}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold">{section.title}</h2>
                  <button
                    onClick={() => navigate(`/browse?genre=${section.slug}`)}
                    className="text-red-500 hover:text-red-400 text-sm font-medium transition-colors"
                  >
                    View All →
                  </button>
                </div>
                <div className="flex gap-4 overflow-x-auto pb-4">
                  {section.movies.map((movie) => (
                    <Movie
                      key={movie.imdbID}
                      title={movie.Title}
                      year={movie.Year}
                      image={movie.Poster}
                      onClick={() => navigate(`/movie/${movie.imdbID}`)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Home;
