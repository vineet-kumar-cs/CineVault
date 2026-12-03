const TMDB_API_KEY = process.env.TMDB_API_KEY;
const BASE_URL = 'https://api.tmdb.org/3';
const IMG_W500 = 'https://image.tmdb.org/t/p/w500';
const IMG_ORIGINAL = 'https://image.tmdb.org/t/p/original';

// In-memory cache (1 hour TTL)
const cache = new Map();
const CACHE_TTL = 60 * 60 * 1000;

const getCached = (key) => {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expires) {
    cache.delete(key);
    return null;
  }
  return entry.data;
};

const setCached = (key, data) => {
  cache.set(key, { data, expires: Date.now() + CACHE_TTL });
};

// Official TMDB movie genre IDs
const MOVIE_GENRES = {
  action: 28,
  adventure: 12,
  animation: 16,
  comedy: 35,
  crime: 80,
  drama: 18,
  fantasy: 14,
  horror: 27,
  mystery: 9648,
  romance: 10749,
  'sci-fi': 878,
  thriller: 53,
};

// Official TMDB TV genre IDs
const TV_GENRES = {
  action: 10759,
  adventure: 10759,
  animation: 16,
  comedy: 35,
  crime: 80,
  drama: 18,
  fantasy: 10765,
  mystery: 9648,
  'sci-fi': 10765,
  thriller: 80,
};

const tmdbFetch = async (endpoint) => {
  const sep = endpoint.includes('?') ? '&' : '?';
  const url = `${BASE_URL}${endpoint}${sep}api_key=${TMDB_API_KEY}&language=en-US`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`TMDB error: ${res.status}`);
  }
  return res.json();
};

// Normalize TMDB movie/tv list item to the shape expected by frontend
const mapListItem = (item) => {
  if (!item || !item.id || !item.poster_path) return null;
  const isTv = item.media_type === 'tv' || (!item.title && item.name);
  const title = item.title || item.name || 'Untitled';
  const date = item.release_date || item.first_air_date || '';
  const year = date ? date.slice(0, 4) : '—';

  return {
    imdbID: isTv ? `tv-${item.id}` : String(item.id),
    Title: title,
    Year: year,
    Poster: `${IMG_W500}${item.poster_path}`,
    Backdrop: item.backdrop_path ? `${IMG_ORIGINAL}${item.backdrop_path}` : `${IMG_W500}${item.poster_path}`,
    Plot: item.overview || 'N/A',
    imdbRating: item.vote_average ? item.vote_average.toFixed(1) : 'N/A',
    MediaType: isTv ? 'series' : 'movie',
  };
};

// Normalize full TMDB movie/tv detail response
const mapDetailItem = (data, isTv = false) => {
  const title = data.title || data.name || 'Untitled';
  const date = data.release_date || data.first_air_date || '';
  const year = date ? date.slice(0, 4) : '—';

  const runtimeMins = data.runtime || (Array.isArray(data.episode_run_time) && data.episode_run_time[0]) || 0;
  const runtime = runtimeMins
    ? `${Math.floor(runtimeMins / 60)}h ${runtimeMins % 60}m`.replace(/^0h /, '')
    : 'N/A';

  const genres = Array.isArray(data.genres) ? data.genres.map((g) => g.name).join(', ') : '';

  const crew = data.credits?.crew || [];
  const cast = data.credits?.cast || [];

  const directors = crew
    .filter((c) => c.job === 'Director')
    .map((c) => c.name)
    .slice(0, 3)
    .join(', ');

  const writers = crew
    .filter((c) => c.job === 'Writer' || c.job === 'Screenplay' || c.department === 'Writing')
    .map((c) => c.name)
    .filter((v, i, a) => a.indexOf(v) === i)
    .slice(0, 3)
    .join(', ');

  const actors = cast
    .slice(0, 5)
    .map((c) => c.name)
    .join(', ');

  const languages = Array.isArray(data.spoken_languages)
    ? data.spoken_languages.map((l) => l.english_name || l.name).join(', ')
    : '';

  return {
    imdbID: isTv ? `tv-${data.id}` : String(data.id),
    Title: title,
    Year: year,
    Runtime: runtime,
    Genre: genres,
    Plot: data.overview || 'N/A',
    Poster: data.poster_path ? `${IMG_W500}${data.poster_path}` : 'N/A',
    Backdrop: data.backdrop_path ? `${IMG_ORIGINAL}${data.backdrop_path}` : 'N/A',
    imdbRating: data.vote_average ? data.vote_average.toFixed(1) : 'N/A',
    imdbVotes: data.vote_count ? data.vote_count.toLocaleString() : 'N/A',
    Director: directors || (isTv && data.created_by?.map((c) => c.name).join(', ')) || 'N/A',
    Writer: writers || 'N/A',
    Actors: actors || 'N/A',
    Language: languages || 'N/A',
    Awards: data.tagline || 'N/A',
  };
};

const dedupeMovies = (list) => {
  const seen = new Map();
  for (const m of list) {
    if (m && m.imdbID && !seen.has(m.imdbID)) {
      seen.set(m.imdbID, m);
    }
  }
  return Array.from(seen.values());
};

// GET /api/search?q=batman&page=1&type=movie
const searchMovies = async (req, res) => {
  try {
    const { q, page = 1, type = '' } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query (q) is required' });
    }

    const endpoint =
      type === 'series'
        ? `/search/tv?query=${encodeURIComponent(q)}&page=${page}`
        : type === 'movie'
          ? `/search/movie?query=${encodeURIComponent(q)}&page=${page}`
          : `/search/multi?query=${encodeURIComponent(q)}&page=${page}`;

    const data = await tmdbFetch(endpoint);
    const movies = (data.results || [])
      .filter((item) => item.media_type !== 'person')
      .map(mapListItem)
      .filter(Boolean);

    res.status(200).json({
      movies,
      totalResults: data.total_results || movies.length,
      page: Number(page),
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/movie/:id  (supports TMDB id "550", "tv-1399", or legacy IMDb "tt1375666")
const getMovieById = async (req, res) => {
  try {
    const { id } = req.params;
    const cacheKey = `movie:${id}`;
    const cached = getCached(cacheKey);
    if (cached) return res.status(200).json(cached);

    let data;
    let isTv = false;

    if (id.startsWith('tt')) {
      // Legacy IMDb ID support via TMDB /find
      const found = await tmdbFetch(`/find/${id}?external_source=imdb_id`);
      const match = found.movie_results?.[0] || found.tv_results?.[0];
      if (!match) {
        return res.status(404).json({ error: 'Movie not found' });
      }
      isTv = Boolean(found.tv_results?.[0] && !found.movie_results?.[0]);
      data = await tmdbFetch(`/${isTv ? 'tv' : 'movie'}/${match.id}?append_to_response=credits`);
    } else if (id.startsWith('tv-')) {
      isTv = true;
      const tvId = id.replace('tv-', '');
      data = await tmdbFetch(`/tv/${tvId}?append_to_response=credits`);
    } else {
      data = await tmdbFetch(`/movie/${id}?append_to_response=credits`);
    }

    const mapped = mapDetailItem(data, isTv);
    setCached(cacheKey, mapped);
    res.status(200).json(mapped);
  } catch (error) {
    res.status(404).json({ error: error.message || 'Movie not found' });
  }
};

// GET /api/trending
const getTrending = async (req, res) => {
  try {
    const cacheKey = 'trending';
    const cached = getCached(cacheKey);
    if (cached) return res.status(200).json({ movies: cached });

    const data = await tmdbFetch('/trending/movie/week');
    const movies = dedupeMovies((data.results || []).map(mapListItem).filter(Boolean));

    setCached(cacheKey, movies);
    res.status(200).json({ movies });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/home -> Featured Trending Hero + Multiple Genre Rows
const getHomeData = async (req, res) => {
  try {
    const cacheKey = 'home_data';
    const cached = getCached(cacheKey);
    if (cached) return res.status(200).json(cached);

    const homeGenres = [
      { name: 'Action', slug: 'action', id: MOVIE_GENRES.action },
      { name: 'Sci-Fi', slug: 'sci-fi', id: MOVIE_GENRES['sci-fi'] },
      { name: 'Comedy', slug: 'comedy', id: MOVIE_GENRES.comedy },
      { name: 'Horror', slug: 'horror', id: MOVIE_GENRES.horror },
      { name: 'Thriller', slug: 'thriller', id: MOVIE_GENRES.thriller },
      { name: 'Drama', slug: 'drama', id: MOVIE_GENRES.drama },
      { name: 'Animation', slug: 'animation', id: MOVIE_GENRES.animation },
    ];

    const [trendingData, ...genreResponses] = await Promise.all([
      tmdbFetch('/trending/movie/week'),
      ...homeGenres.map((g) =>
        tmdbFetch(`/discover/movie?with_genres=${g.id}&sort_by=popularity.desc&page=1`)
      ),
    ]);

    const trending = dedupeMovies((trendingData.results || []).map(mapListItem).filter(Boolean));

    // Fetch full details (runtime + genre names) for top 5 trending hero slides
    const top5Ids = trending.slice(0, 5).map((m) => m.imdbID);
    const featured = await Promise.all(
      top5Ids.map(async (id) => {
        const detail = await tmdbFetch(`/movie/${id}?append_to_response=credits`);
        return mapDetailItem(detail, false);
      })
    );

    const sections = [
      { title: '🔥 Trending Now', slug: 'all', movies: trending },
      ...homeGenres.map((g, idx) => ({
        title: g.name,
        slug: g.slug,
        movies: dedupeMovies(
          (genreResponses[idx]?.results || []).map(mapListItem).filter(Boolean)
        ),
      })),
    ];

    const payload = { featured, sections };
    setCached(cacheKey, payload);
    res.status(200).json(payload);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// GET /api/discover?genre=all&type= -> 100+ real TMDB movies across genres
const discoverMovies = async (req, res) => {
  try {
    const genre = (req.query.genre || 'all').toLowerCase();
    const type = (req.query.type || '').toLowerCase();

    const cacheKey = `discover:${genre}:${type}`;
    let allMovies = getCached(cacheKey);

    if (!allMovies) {
      const isTv = type === 'series';
      const genreId = isTv ? TV_GENRES[genre] : MOVIE_GENRES[genre];
      const baseEndpoint = isTv ? '/discover/tv' : '/discover/movie';

      // Fetch 6 pages (120 items) for 'all', 3 pages (60 items) for specific genres
      const pageCount = genre === 'all' ? 6 : 3;
      const pages = Array.from({ length: pageCount }, (_, i) => i + 1);

      const responses = await Promise.all(
        pages.map((p) => {
          const genreParam = genre !== 'all' && genreId ? `&with_genres=${genreId}` : '';
          return tmdbFetch(`${baseEndpoint}?sort_by=popularity.desc${genreParam}&page=${p}`);
        })
      );

      const items = responses.flatMap((r) =>
        (r.results || []).map((item) =>
          mapListItem({ ...item, media_type: isTv ? 'tv' : 'movie' })
        )
      );

      allMovies = dedupeMovies(items.filter(Boolean));
      setCached(cacheKey, allMovies);
    }

    res.status(200).json({
      movies: allMovies,
      totalResults: allMovies.length,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  searchMovies,
  getMovieById,
  getTrending,
  getHomeData,
  discoverMovies,
};
