const mongoose = require('mongoose');

const REVIEW_TAGS = [
  'Peak Cinema',
  'Must Watch',
  'Good Good',
  'Not Worth',
  'Garbage',
];

const ReviewSchema = new mongoose.Schema(
  {
    movieId: {
      type: String,
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    userName: {
      type: String,
      required: true,
    },
    tag: {
      type: String,
      required: true,
      enum: REVIEW_TAGS,
    },
    comment: {
      type: String,
      required: [true, 'Comment is required'],
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Review', ReviewSchema);
module.exports.REVIEW_TAGS = REVIEW_TAGS;
