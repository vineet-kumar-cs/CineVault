const express = require('express');
const router = express.Router();
const {
  getReviewsByMovie,
  createReview,
  deleteReview,
} = require('../controllers/reviewController');

router.get('/:movieId', getReviewsByMovie);
router.post('/:movieId', createReview);
router.delete('/:reviewId', deleteReview);

module.exports = router;
