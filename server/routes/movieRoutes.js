const express = require('express');
const router = express.Router();
const {
  searchMovies,
  getMovieById,
  getTrending,
  getHomeData,
  discoverMovies,
} = require('../controllers/movieController');

router.get('/home', getHomeData);
router.get('/discover', discoverMovies);
router.get('/search', searchMovies);
router.get('/trending', getTrending);
router.get('/movie/:id', getMovieById);

module.exports = router;


