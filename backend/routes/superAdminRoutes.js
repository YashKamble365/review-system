const express = require('express');
const { 
    getPendingInstitutes, 
    approveInstitute, 
    rejectInstitute,
    getDashboardStats,
    getAllInstitutes,
    getPlatformAnalytics
} = require('../controllers/superAdminController');
const { protect, checkRole } = require('../middleware/auth');

const router = express.Router();

// All routes in this file are protected and require a 'super_admin' role
router.use(protect, checkRole('super_admin'));

router.get('/stats', getDashboardStats);
router.get('/pending-institutes', getPendingInstitutes);
router.get('/institutes', getAllInstitutes);
router.put('/approve/:instituteId', approveInstitute);
router.put('/reject/:instituteId', rejectInstitute);
router.get('/platform-analytics', getPlatformAnalytics);

module.exports = router;
