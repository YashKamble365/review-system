const express = require('express');
const router = express.Router();
const { submitReview, getInstituteReviews, getInstituteReviewSummary, markReviewHelpful, getMyReviews } = require('../controllers/reviewController');
const { protect, checkRole } = require('../middleware/auth');

// @route   POST /api/reviews/submit
// @desc    Submit a new review
// @access  Private (Students only)
router.post('/submit', protect, checkRole('student'), submitReview);

// @route   GET /api/reviews/institute/:instituteId
// @desc    Get reviews for a specific institute
// @access  Public
router.get('/institute/:instituteId', getInstituteReviews);

// @route   GET /api/reviews/institute/:instituteId/summary
// @desc    Get review summary for an institute
// @access  Public
router.get('/institute/:instituteId/summary', getInstituteReviewSummary);

// @route   POST /api/reviews/:reviewId/:action
// @desc    Mark review as helpful/not helpful
// @access  Private
router.post('/:reviewId/:action', protect, markReviewHelpful);

// @route   GET /api/reviews/my-reviews
// @desc    Get current user's reviews
// @access  Private (Students only)
router.get('/my-reviews', protect, checkRole('student'), getMyReviews);

module.exports = router;
