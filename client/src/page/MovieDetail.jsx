import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import godFallback from '../assets/god.jpg';
import socket from '../socket';
import { getUser } from '../utils/auth';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:1000';

const VERDICT_TAGS = [
  {
    label: 'Peak Cinema',
    badge: 'bg-purple-500/20 text-purple-300 border-purple-500/50',
    activeBtn: 'bg-purple-600 text-white border-purple-500 shadow-lg shadow-purple-600/30',
    bar: 'bg-purple-500',
    dot: 'bg-purple-500',
  },
  {
    label: 'Must Watch',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
    activeBtn: 'bg-emerald-600 text-white border-emerald-500 shadow-lg shadow-emerald-600/30',
    bar: 'bg-emerald-500',
    dot: 'bg-emerald-500',
  },
  {
    label: 'Good Good',
    badge: 'bg-sky-500/20 text-sky-300 border-sky-500/50',
    activeBtn: 'bg-sky-600 text-white border-sky-500 shadow-lg shadow-sky-600/30',
    bar: 'bg-sky-500',
    dot: 'bg-sky-500',
  },
  {
    label: 'Not Worth',
    badge: 'bg-orange-500/20 text-orange-300 border-orange-500/50',
    activeBtn: 'bg-orange-600 text-white border-orange-500 shadow-lg shadow-orange-600/30',
    bar: 'bg-orange-500',
    dot: 'bg-orange-500',
  },
  {
    label: 'Garbage',
    badge: 'bg-red-600/20 text-red-400 border-red-600/50',
    activeBtn: 'bg-red-600 text-white border-red-500 shadow-lg shadow-red-600/30',
    bar: 'bg-red-600',
    dot: 'bg-red-600',
  },
];

const getTagStyle = (tagLabel) =>
  VERDICT_TAGS.find((t) => t.label === tagLabel) || VERDICT_TAGS[2];

const getSavedWatchlist = () => {
  try {
    return JSON.parse(localStorage.getItem('watchlist') || '[]');
  } catch {
    return [];
  }
};

const MovieDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const user = getUser();

  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [watchlist, setWatchlist] = useState(getSavedWatchlist);
  const [imgError, setImgError] = useState(false);

  // Review state
  const [reviews, setReviews] = useState([]);
  const [selectedTag, setSelectedTag] = useState('Must Watch');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const inWatchlist = watchlist.some((m) => m.imdbID === id);

  useEffect(() => {
    let active = true;

    const fetchMovieAndReviews = async () => {
      try {
        const [movieRes, reviewRes] = await Promise.all([
          fetch(`${API_URL}/api/movie/${id}`),
          fetch(`${API_URL}/api/reviews/${id}`),
        ]);

        const movieData = await movieRes.json();
        const reviewData = await reviewRes.json();

        if (active && movieRes.ok) {
          setMovie(movieData);
        }
        if (active && reviewRes.ok) {
          setReviews(reviewData.reviews || []);
        }
      } catch (error) {
        console.log('Failed to fetch movie/reviews:', error);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchMovieAndReviews();

    // Join Socket.IO room for this movie
    socket.emit('movie:join', id);

    const handleReviewAdded = (newReview) => {
      if (newReview.movieId !== id) return;
      setReviews((prev) => {
        if (prev.some((r) => r._id === newReview._id)) return prev;
        return [newReview, ...prev];
      });
    };

    const handleReviewDeleted = (deletedId) => {
      setReviews((prev) => prev.filter((r) => r._id !== deletedId));
    };

    socket.on('review:added', handleReviewAdded);
    socket.on('review:deleted', handleReviewDeleted);

    return () => {
      active = false;
      socket.emit('movie:leave', id);
      socket.off('review:added', handleReviewAdded);
      socket.off('review:deleted', handleReviewDeleted);
    };
  }, [id]);

  const handleAddWatchlist = () => {
    if (!movie) return;
    const current = getSavedWatchlist();

    if (inWatchlist) {
      const updated = current.filter((m) => m.imdbID !== movie.imdbID);
      localStorage.setItem('watchlist', JSON.stringify(updated));
      setWatchlist(updated);
    } else {
      const updated = [
        ...current,
        {
          imdbID: movie.imdbID,
          Title: movie.Title,
          Year: movie.Year,
          Poster: movie.Poster,
        },
      ];
      localStorage.setItem('watchlist', JSON.stringify(updated));
      setWatchlist(updated);
    }
  };

  const handleWatchNow = () => {
    if (!movie?.Title) return;
    const searchUrl = `https://movieboxonline.net/search-result?keyword=${encodeURIComponent(movie.Title)}`;
    window.open(searchUrl, '_blank', 'noopener,noreferrer');
  };

  const handlePostReview = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (!comment.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/reviews/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user._id,
          userName: user.name,
          tag: selectedTag,
          comment: comment.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setReviews((prev) => {
          if (prev.some((r) => r._id === data.review._id)) return prev;
          return [data.review, ...prev];
        });
        setComment('');
      } else {
        alert(data.error || 'Failed to post review');
      }
    } catch {
      alert('Server not responding');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!user) return;
    try {
      const res = await fetch(`${API_URL}/api/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user._id }),
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r._id !== reviewId));
      }
    } catch {
      alert('Failed to delete review');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading movie...</p>
        </div>
      </div>
    );
  }

  if (!movie) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Movie not found</h1>
          <button
            onClick={() => navigate(-1)}
            className="text-red-500 hover:text-red-400 transition-colors"
          >
            ← Go back
          </button>
        </div>
      </div>
    );
  }

  const genres = movie.Genre ? movie.Genre.split(', ') : [];
  const posterSrc = movie.Poster && movie.Poster !== 'N/A' && !imgError ? movie.Poster : godFallback;

  // Compute verdict meter counts & top verdict
  const totalReviews = reviews.length;
  const tagCounts = VERDICT_TAGS.map((t) => {
    const count = reviews.filter((r) => r.tag === t.label).length;
    const percent = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
    return { ...t, count, percent };
  });

  const topVerdict =
    totalReviews > 0
      ? tagCounts.reduce((best, curr) => (curr.count > best.count ? curr : best), tagCounts[0])
      : null;

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Back button */}
      <div className="p-5 max-w-5xl mx-auto">
        <button
          onClick={() => navigate(-1)}
          className="text-gray-400 hover:text-white text-sm flex items-center gap-2 transition-colors"
        >
          ← Back
        </button>
      </div>

      {/* Movie Content */}
      <div className="max-w-5xl mx-auto px-6 pb-16">
        <div className="flex flex-col md:flex-row gap-8">
          {/* Poster */}
          <div className="flex-shrink-0">
            <img
              className="w-64 md:w-72 rounded-xl shadow-2xl shadow-red-900/20 border border-zinc-800 bg-zinc-900 object-cover"
              src={posterSrc}
              alt={movie.Title}
              onError={() => setImgError(true)}
            />
          </div>

          {/* Details */}
          <div className="flex-1">
            <h1 className="text-3xl sm:text-4xl font-bold mb-2">{movie.Title}</h1>
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              {genres.map((genre) => (
                <span
                  key={genre}
                  className="px-3 py-1 bg-red-600/20 text-red-500 rounded-full text-xs font-medium"
                >
                  {genre}
                </span>
              ))}
              <span className="text-gray-500 text-sm">
                • {movie.Year} • {movie.Runtime}
              </span>
            </div>

            {/* Rating */}
            {movie.imdbRating && movie.imdbRating !== 'N/A' && (
              <div className="flex items-center gap-2 mb-6">
                <span className="text-yellow-500 text-lg">⭐</span>
                <span className="text-white font-bold text-lg">{movie.imdbRating}</span>
                <span className="text-gray-500 text-sm">/ 10</span>
                {movie.imdbVotes && movie.imdbVotes !== 'N/A' && (
                  <span className="text-gray-600 text-xs ml-2">({movie.imdbVotes} votes)</span>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 mb-8">
              <button
                onClick={handleWatchNow}
                className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium text-sm transition-all active:scale-95 shadow-lg shadow-red-600/25 flex items-center gap-2"
              >
                <span>▶</span> Watch Now
              </button>
              <button
                onClick={handleAddWatchlist}
                className={`px-6 py-2.5 rounded-lg font-medium text-sm transition-all active:scale-95 ${
                  inWatchlist
                    ? 'bg-zinc-700 hover:bg-zinc-600 text-gray-300'
                    : 'border border-zinc-700 hover:border-red-600 text-gray-300 hover:text-white'
                }`}
              >
                {inWatchlist ? '✓ In Watchlist' : '+ Add to Watchlist'}
              </button>
            </div>

            {/* About */}
            {movie.Plot && movie.Plot !== 'N/A' && (
              <div className="mb-8">
                <h3 className="text-lg font-semibold mb-3 text-red-500">About</h3>
                <p className="text-gray-400 leading-relaxed">{movie.Plot}</p>
              </div>
            )}

            {/* Crew */}
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-5">
              <h3 className="text-lg font-semibold mb-4 text-red-500">Cast & Crew</h3>
              <div className="flex flex-col gap-3">
                {movie.Director && movie.Director !== 'N/A' && (
                  <div className="flex items-start gap-3">
                    <span className="text-gray-500 text-sm w-20 flex-shrink-0">Director</span>
                    <span className="text-white font-medium">{movie.Director}</span>
                  </div>
                )}
                {movie.Writer && movie.Writer !== 'N/A' && (
                  <div className="flex items-start gap-3">
                    <span className="text-gray-500 text-sm w-20 flex-shrink-0">Writer</span>
                    <span className="text-white font-medium">{movie.Writer}</span>
                  </div>
                )}
                {movie.Actors && movie.Actors !== 'N/A' && (
                  <div className="flex items-start gap-3">
                    <span className="text-gray-500 text-sm w-20 flex-shrink-0">Stars</span>
                    <span className="text-white font-medium">{movie.Actors}</span>
                  </div>
                )}
                {movie.Language && movie.Language !== 'N/A' && (
                  <div className="flex items-start gap-3">
                    <span className="text-gray-500 text-sm w-20 flex-shrink-0">Language</span>
                    <span className="text-white font-medium">{movie.Language}</span>
                  </div>
                )}
                {movie.Awards && movie.Awards !== 'N/A' && (
                  <div className="flex items-start gap-3">
                    <span className="text-gray-500 text-sm w-20 flex-shrink-0">Awards</span>
                    <span className="text-yellow-500 font-medium">{movie.Awards}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ===================== COMMUNITY VERDICT & REVIEWS ===================== */}
        <div className="mt-12 pt-10 border-t border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                Community Reviews
                <span className="text-xs font-normal px-2.5 py-0.5 bg-zinc-800 text-gray-400 rounded-full">
                  {totalReviews}
                </span>
              </h2>
              <p className="text-gray-500 text-sm mt-1">
                Live updates enabled — see what others think in real time
              </p>
            </div>
            {topVerdict && (
              <div className={`px-4 py-1.5 rounded-full border text-sm font-semibold ${topVerdict.badge}`}>
                Verdict: {topVerdict.label} ({topVerdict.percent}%)
              </div>
            )}
          </div>

          {/* Color Parameter Meter */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 mb-8">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-gray-300">Audience Parameter</span>
              <span className="text-xs text-gray-500">
                {totalReviews === 0 ? 'No ratings yet' : `Based on ${totalReviews} review${totalReviews > 1 ? 's' : ''}`}
              </span>
            </div>

            {/* Segmented color bar */}
            <div className="w-full h-3.5 bg-zinc-800 rounded-full overflow-hidden flex mb-4">
              {totalReviews > 0 &&
                tagCounts.map(
                  (t) =>
                    t.count > 0 && (
                      <div
                        key={t.label}
                        style={{ width: `${(t.count / totalReviews) * 100}%` }}
                        className={`${t.bar} h-full transition-all duration-500`}
                        title={`${t.label}: ${t.count} (${t.percent}%)`}
                      />
                    )
                )}
            </div>

            {/* Legend */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {tagCounts.map((t) => (
                <div
                  key={t.label}
                  className="flex items-center justify-between bg-zinc-950/70 border border-zinc-800/80 rounded-lg px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${t.dot}`}></span>
                    <span className="text-gray-300 truncate">{t.label}</span>
                  </div>
                  <span className="text-gray-400 font-semibold ml-1">{t.percent}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Write a Review Form */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 mb-8">
            {user ? (
              <form onSubmit={handlePostReview}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-white">Leave your review</h3>
                  <span className="text-xs text-gray-400">
                    Posting as <span className="text-red-400 font-medium">{user.name}</span>
                  </span>
                </div>

                {/* 5 Verdict Tag Options */}
                <div className="flex flex-wrap gap-2.5 mb-4">
                  {VERDICT_TAGS.map((t) => {
                    const isSelected = selectedTag === t.label;
                    return (
                      <button
                        key={t.label}
                        type="button"
                        onClick={() => setSelectedTag(t.label)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all active:scale-95 ${
                          isSelected
                            ? t.activeBtn
                            : 'bg-zinc-800/70 text-gray-400 border-zinc-700 hover:border-zinc-500 hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                <textarea
                  rows="3"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write what you thought about this movie..."
                  required
                  className="w-full px-4 py-3 bg-zinc-800 border border-zinc-700 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-red-600 transition-colors text-sm mb-4 resize-none"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition-all active:scale-95 shadow-lg shadow-red-600/25"
                  >
                    {submitting ? 'Posting...' : 'Post Review'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-white">Want to leave a review?</h3>
                  <p className="text-gray-400 text-sm">
                    Login to pick a verdict tag and share your thoughts.
                  </p>
                </div>
                <button
                  onClick={() => navigate('/login')}
                  className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-all active:scale-95 flex-shrink-0"
                >
                  Login to Review
                </button>
              </div>
            )}
          </div>

          {/* Reviews List */}
          {reviews.length === 0 ? (
            <div className="text-center py-12 bg-zinc-900/30 border border-zinc-800 rounded-2xl">
              <p className="text-gray-500 text-sm">
                No reviews yet. Be the first to review {movie.Title}!
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {reviews.map((rev) => {
                const style = getTagStyle(rev.tag);
                const isOwner = user && String(user._id) === String(rev.userId);
                return (
                  <div
                    key={rev._id}
                    className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-red-600 flex items-center justify-center text-sm font-bold flex-shrink-0">
                          {rev.userName?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-white">{rev.userName}</p>
                          <p className="text-xs text-gray-500">
                            {rev.createdAt
                              ? new Date(rev.createdAt).toLocaleString()
                              : 'Just now'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-3 py-1 rounded-full border text-xs font-semibold ${style.badge}`}
                        >
                          {rev.tag}
                        </span>
                        {isOwner && (
                          <button
                            onClick={() => handleDeleteReview(rev._id)}
                            className="text-xs text-gray-500 hover:text-red-500 px-2 py-1 transition-colors"
                            title="Delete your review"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line">
                      {rev.comment}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MovieDetail;
