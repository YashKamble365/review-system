const express = require('express');
// --- UPDATED: Added getInstituteDepartments ---
const {
    registerInstitute,
    getApprovedInstitutes,
    getInstituteById,
    getInstituteDepartments
} = require('../controllers/instituteController');

const router = express.Router();

// @route   POST /api/institutes/register
// @desc    Register a new institute and its admin
// @access  Public
router.post('/register', registerInstitute);

// @route   GET /api/institutes
// @desc    Get a list of all approved institutes
// @access  Public
router.get('/', getApprovedInstitutes);

// @route   GET /api/institutes/:id
// @desc    Get details of a specific approved institute
// @access  Public
router.get('/:id', getInstituteById);

// @route   GET /api/institutes/:id/departments
// @desc    Get all departments for a specific institute
// @access  Public
router.get('/:id/departments', getInstituteDepartments);


module.exports = router;
