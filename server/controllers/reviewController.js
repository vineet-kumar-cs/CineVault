const Review = require('../models/Review');
const { REVIEW_TAGS } = require('../models/Review');

// GET /api/reviews/:movieId
const getReviewsByMovie = async (req, res) => {
  try {
    const { movieId } = req.params;
    const reviews = await Review.find({ movieId }).sort({ createdAt: -1 });
    res.status(200).json({ reviews });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// POST /api/reviews/:movieId
const createReview = async (req, res) => {
  try {
    const { movieId } = req.params;
    const { userId, userName, tag, comment } = req.body;

    if (!userId || !userName) {
      return res.status(401).json({ error: 'Please login to post a review' });
    }

    if (!REVIEW_TAGS.includes(tag)) {
      return res.status(400).json({ error: 'Please select a valid verdict tag' });
    }

    if (!comment || !comment.trim()) {
      return res.status(400).json({ error: 'Please write a comment' });
    }

    const review = new Review({
      movieId,
      userId,
      userName,
      tag,
      comment: comment.trim(),
    });

    await review.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`movie:${movieId}`).emit('review:added', review);
    }

    res.status(201).json({ review });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// DELETE /api/reviews/:reviewId
const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { userId } = req.body;

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    if (String(review.userId) !== String(userId)) {
      return res.status(403).json({ error: 'You can only delete your own review' });
    }

    await Review.findByIdAndDelete(reviewId);

    const io = req.app.get('io');
    if (io) {
      io.to(`movie:${review.movieId}`).emit('review:deleted', reviewId);
    }

    res.status(200).json({ mess: 'Review deleted', reviewId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = { getReviewsByMovie, createReview, deleteReview };
