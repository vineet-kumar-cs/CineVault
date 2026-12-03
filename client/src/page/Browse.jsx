import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Movie from '../component/Movie';
import Sidebar from '../component/Sidebar';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:1000';

const GENRES = [
  { label: 'All (100+)', value: 'all' },
  { label: 'Action', value: 'action' },
  { label: 'Sci-Fi', value: 'sci-fi' },
  { label: 'Comedy', value: 'comedy' },
  { label: 'Horror', value: 'horror' },
  { label: 'Thriller', value: 'thriller' },
  { label: 'Drama', value: 'drama' },
  { label: 'Romance', value: 'romance' },
  { label: 'Animation', value: 'animation' },
  { label: 'Crime', value: 'crime' },
  { label: 'Adventure', value: 'adventure' },
  { label: 'Fantasy', value: 'fantasy' },
  { label: 'Mystery', value: 'mystery' },
];

const Browse = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialGenre = searchParams.get('genre') || 'all';

  const [query, setQuery] = useState(initialQuery);
  const [genre, setGenre] = useState(initialGenre);
  const [type, setType] = useState('');
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [mode, setMode] = useState(initialQuery ? 'search' : 'discover');
  const [searchPage, setSearchPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const sentinelRef = useRef(null);

  const loadDiscover = useCallback(async (selectedGenre, selectedType) => {
    setLoading(true);
    setMode('discover');
    try {
      let url = `${API_URL}/api/discover?genre=${encodeURIComponent(selectedGenre)}`;
      if (selectedType) url += `&type=${selectedType}`;

      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) {
        const list = data.movies || [];
        setMovies(list);
        setTotalResults(list.length);
      } else {
        setMovies([]);
        setTotalResults(0);
      }
    } catch (error) {
      console.log('Failed to load movies:', error);
      setMovies([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const searchMovies = useCallback(async (searchQuery, pageNum, selectedType, append = false) => {
    if (!searchQuery.trim()) return;
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setMode('search');
    }
    try {
      let url = `${API_URL}/api/search?q=${encodeURIComponent(searchQuery.trim())}&page=${pageNum}`;
      if (selectedType) url += `&type=${selectedType}`;

      const res = await fetch(url);
      const data = await res.json();

      if (res.ok) {
        const incoming = data.movies || [];
        setTotalResults(Number(data.totalResults) || 0);
        setSearchPage(pageNum);
        setMovies((prev) => {
          if (!append) return incoming;
          const seen = new Set(prev.map((m) => m.imdbID));
          return [...prev, ...incoming.filter((m) => !seen.has(m.imdbID))];
        });
      } else if (!append) {
        setMovies([]);
        setTotalResults(0);
      }
    } catch (error) {
      console.log('Search failed:', error);
      if (!append) {
        setMovies([]);
        setTotalResults(0);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery) {
      searchMovies(initialQuery, 1, '', false);
    } else {
      loadDiscover(initialGenre, '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pure infinite scroll for search results when there are more movies
  useEffect(() => {
    if (mode !== 'search' || loading || loadingMore) return;
    if (movies.length >= totalResults) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          searchMovies(query, searchPage + 1, type, true);
        }
      },
      { threshold: 0.2 }
    );

    const el = sentinelRef.current;
    if (el) observer.observe(el);
    return () => observer.disconnect();
  }, [mode, loading, loadingMore, movies.length, totalResults, query, searchPage, type, searchMovies]);

  const handleGenreSelect = (selectedGenre) => {
    setGenre(selectedGenre);
    setQuery('');
    setSearchParams(selectedGenre === 'all' ? {} : { genre: selectedGenre });
    loadDiscover(selectedGenre, type);
  };

  const handleSearchSubmit = () => {
    if (!query.trim()) {
      loadDiscover(genre, type);
      return;
    }
    setSearchParams({ q: query.trim() });
    searchMovies(query, 1, type, false);
  };

  const handleTypeChange = (e) => {
    const newType = e.target.value;
    setType(newType);
    if (mode === 'search' && query.trim()) {
      searchMovies(query, 1, newType, false);
    } else {
      loadDiscover(genre, newType);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex">
      <Sidebar />

      {/* Main Content */}
      <main className="md:ml-56 flex-1 min-w-0 p-4 sm:p-6 pb-20 md:pb-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Browse Movies</h1>
            <p className="text-gray-500 text-sm mt-1">
              Scroll through 100+ movies across genres
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={type}
              onChange={handleTypeChange}
              className="bg-zinc-900 border border-zinc-700 text-gray-300 px-4 py-2.5 rounded-lg text-sm focus:outline-none focus:border-red-600 transition-colors cursor-pointer"
            >
              <option value="">All Types</option>
              <option value="movie">🎬 Movies</option>
              <option value="series">📺 Series</option>
            </select>
          </div>
        </div>

        {/* Search */}
        <div className="relative w-full max-w-lg mb-6 flex gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearchSubmit()}
            placeholder="Search any movie... (press Enter)"
            className="w-full px-4 py-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-red-600 transition-colors text-sm"
          />
          <button
            onClick={handleSearchSubmit}
            className="px-5 py-2.5 bg-red-600 hover:bg-red-700 rounded-lg text-sm font-medium transition-all active:scale-95 flex-shrink-0"
          >
            Search
          </button>
        </div>

        {/* Genre Pills */}
        <div className="flex flex-wrap gap-2 mb-6">
          {GENRES.map((g) => {
            const active = mode === 'discover' && genre === g.value;
            return (
              <button
                key={g.value}
                onClick={() => handleGenreSelect(g.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all active:scale-95 ${
                  active
                    ? 'bg-red-600 text-white border-red-600 shadow-lg shadow-red-600/25'
                    : 'bg-zinc-900 text-gray-400 border-zinc-800 hover:border-red-600 hover:text-white'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>

        {/* Results info */}
        {!loading && (
          <p className="text-gray-500 text-sm mb-5">
            {mode === 'search'
              ? totalResults > 0
                ? `Found ${totalResults} results for "${query}"`
                : `No results found for "${query}"`
              : `Showing ${movies.length} ${
                  GENRES.find((g) => g.value === genre)?.label || ''
                } titles`}
          </p>
        )}

        {/* Loading */}
        {loading ? (
          <div className="flex flex-wrap gap-5">
            {[...Array(18)].map((_, i) => (
              <div key={i} className="w-40 sm:w-44 flex-shrink-0">
                <div className="w-full h-56 sm:h-60 bg-zinc-800 rounded-lg animate-pulse"></div>
                <div className="mt-2 h-4 bg-zinc-800 rounded animate-pulse w-3/4"></div>
                <div className="mt-1 h-3 bg-zinc-800 rounded animate-pulse w-1/2"></div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Movie Grid - pure scroll */}
            <div className="flex flex-wrap gap-5">
              {movies.map((movie) => (
                <Movie
                  key={movie.imdbID}
                  title={movie.Title}
                  year={movie.Year}
                  image={movie.Poster}
                  onClick={() => navigate(`/movie/${movie.imdbID}`)}
                />
              ))}
            </div>

            {/* Infinite scroll trigger for search */}
            {mode === 'search' && movies.length < totalResults && (
              <div ref={sentinelRef} className="py-8 flex justify-center">
                {loadingMore && (
                  <div className="w-8 h-8 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default Browse;
