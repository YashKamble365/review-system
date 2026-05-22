/* --------------------------------------------- */
/* ./controllers/instituteController.js          */
/* (This is the complete and updated file)       */
/* --------------------------------------------- */
const bcrypt = require('bcryptjs');
const { ObjectId } = require('mongodb');

// @desc    Register a new institute
// @route   POST /api/institutes/register
// @access  Public
exports.registerInstitute = async (req, res) => {
    const { 
        instituteName, 
        location, 
        website, 
        description, 
        adminName, 
        email,
        password 
    } = req.body;
    const db = req.db;

    try {
        const existingInstitute = await db.collection('institutes').findOne({ name: instituteName });
        if (existingInstitute) {
            return res.status(400).json({ message: "An institute with this name already exists." });
        }
        const existingAdmin = await db.collection('users').findOne({ email: email });
        if (existingAdmin) {
            return res.status(400).json({ message: "An admin with this email already exists." });
        }
        const newInstitute = {
            name: instituteName,
            location,
            website,
            description,
            logoUrl: null,
            status: 'pending_approval',
            createdAt: new Date()
        };
        const instituteResult = await db.collection('institutes').insertOne(newInstitute);
        const newInstituteId = instituteResult.insertedId;
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        const newAdmin = {
            name: adminName,
            email: email,
            password: hashedPassword,
            role: 'institute_admin',
            institute_id: newInstituteId,
            createdAt: new Date()
        };
        await db.collection('users').insertOne(newAdmin);
        res.status(201).json({ message: "Institute registration submitted successfully. It will be reviewed by an administrator." });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all approved institutes for the dropdown
// @route   GET /api/institutes
// @access  Public
exports.getApprovedInstitutes = async (req, res) => {
    const db = req.db;
    try {
        const institutes = await db.collection('institutes')
            .find({ status: 'approved' })
            .project({ name: 1 }) // Only fetch the name and _id fields
            .toArray();
        res.json(institutes);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get details of a specific approved institute
// @route   GET /api/institutes/:id
// @access  Public
exports.getInstituteById = async (req, res) => {
    const db = req.db;
    const { id } = req.params;

    try {
        const institute = await db.collection('institutes').findOne({
            _id: new ObjectId(id),
            status: 'approved'
        });

        if (!institute) {
            return res.status(404).json({ message: "Institute not found or not approved." });
        }

        // Remove sensitive info if any
        const { status, createdAt, ...publicInfo } = institute;
        res.json(publicInfo);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all departments for a specific institute
// @route   GET /api/institutes/:id/departments
// @access  Public
exports.getInstituteDepartments = async (req, res) => {
    const db = req.db;
    const { id } = req.params; // Get institute ID from the URL

    try {
        const departments = await db.collection('departments')
            .find({ institute_id: new ObjectId(id) })
            .project({ name: 1 }) // Only send back the name and ID
            .sort({ name: 1 })
            .toArray();
        res.json(departments);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};


/* --------------------------------------------- */
/* ./routes/instituteRoutes.js                   */
/* (Add this new route to your existing file)    */
/* --------------------------------------------- */

// ... (your existing routes like '/register' and '/')

// const { getInstituteDepartments } = require('../controllers/instituteController'); // Make sure to import it

// @route   GET /api/institutes/:id/departments
// @desc    Get all departments for a specific institute
// @access  Public
// router.get('/:id/departments', getInstituteDepartments);

// ... (module.exports = router;)
