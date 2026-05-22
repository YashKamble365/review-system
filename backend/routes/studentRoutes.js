const express = require('express');
const { registerStudent, getStudentStats, getStudentInstitute, getStudentReviews, updateStudentProfile } = require('../controllers/studentController');
const { protect, checkRole } = require('../middleware/auth');

const router = express.Router();

// Public routes
router.post('/register', registerStudent);

// Protected routes (require authentication)
router.use(protect, checkRole('student'));

// @route   GET /api/students/stats
// @desc    Get student statistics (reviews submitted, etc.)
// @access  Private (Student only)
router.get('/stats', getStudentStats);

// @route   GET /api/students/institute/:instituteId
// @desc    Get institute information for a student
// @access  Private (Student only)
router.get('/institute/:instituteId', getStudentInstitute);

// @route   GET /api/students/reviews
// @desc    Get all reviews submitted by the student
// @access  Private (Student only)
router.get('/reviews', getStudentReviews);

// @route   PUT /api/students/profile
// @desc    Update student profile
// @access  Private (Student only)
router.put('/profile', updateStudentProfile);

module.exports = router;
