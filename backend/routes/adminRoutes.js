const express = require('express');
const {
    getDashboardStats,
    getInstituteReviews,
    getAnalyticsData,
    addDepartment,
    addFaculty,
    getDepartments,
    getFaculty,
    updateDepartment,
    updateFaculty,
    deleteDepartment,
    deleteFaculty,
    // --- NEW IMPORTS ---
    getInstituteStudents,
    approveStudent,
    deleteStudent
} = require('../controllers/adminController');
const { protect, checkRole } = require('../middleware/auth');

const router = express.Router();

// Protect all routes in this file and ensure the user is an institute admin
router.use(protect, checkRole('institute_admin'));

// Dashboard routes
router.get('/stats', getDashboardStats);
router.get('/reviews', getInstituteReviews);
router.get('/analytics', getAnalyticsData);

// Department Management routes
router.get('/departments', getDepartments);
router.post('/departments', addDepartment);
router.put('/departments/:id', updateDepartment);
router.delete('/departments/:id', deleteDepartment);

// Faculty Management routes
router.get('/faculty', getFaculty);
router.post('/faculty', addFaculty);
router.put('/faculty/:id', updateFaculty);
router.delete('/faculty/:id', deleteFaculty);

// --- NEW STUDENT MANAGEMENT ROUTES ---
router.get('/students', getInstituteStudents);
router.put('/students/:id/approve', approveStudent);
router.delete('/students/:id', deleteStudent);

module.exports = router;
