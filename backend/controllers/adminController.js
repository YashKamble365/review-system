const { ObjectId } = require('mongodb');

// Helper function to check for institute ID
function checkInstituteId(req, res) {
    console.log('🔐 Checking admin user:', req.user);
    if (!req.user || !req.user.institute_id) {
        console.error('❌ Admin user missing institute_id:', req.user);
        res.status(400).json({ message: 'Admin user is not associated with an institute. Cannot perform this action.' });
        return null;
    }
    console.log('✅ Admin institute_id:', req.user.institute_id);

    // Check if this admin's institute_id matches the review's instituteId
    console.log('🔍 Checking if admin can see reviews for institute:', req.user.institute_id);

    return req.user.institute_id;
}

// @desc    Get dashboard stats for a specific institute
// @route   GET /api/admin/stats
exports.getDashboardStats = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    const { department } = req.query; 

    try {
        const baseMatch = { institute_id: new ObjectId(instituteId) };
        const departmentMatch = (department && department !== 'all') 
            ? { ...baseMatch, department: department } 
            : baseMatch;

        const stats = {
            totalReviews: await db.collection('reviews').countDocuments({ ...departmentMatch, instituteId: new ObjectId(instituteId) }),
            averageRating: (await db.collection('reviews').aggregate([
                { $match: { ...departmentMatch, instituteId: new ObjectId(instituteId) } },
                { $group: { _id: null, avgRating: { $avg: '$overallRating' } } }
            ]).toArray())[0]?.avgRating || 0,
            totalDepartments: await db.collection('departments').countDocuments(baseMatch),
            totalFaculty: await db.collection('faculty').countDocuments({ ...departmentMatch, institute_id: new ObjectId(instituteId) })
        };
        res.json(stats);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get aggregated analytics data for charts
// @route   GET /api/admin/analytics
exports.getAnalyticsData = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    const { department } = req.query;

    try {
        const baseMatch = { institute_id: new ObjectId(instituteId) };
        const departmentMatch = (department && department !== 'all') 
            ? { ...baseMatch, department: department } 
            : baseMatch;

        // Ratings Distribution Data
        const ratingsData = await db.collection('reviews').aggregate([
            { $match: { ...departmentMatch, instituteId: new ObjectId(instituteId) } },
            { $group: { _id: "$overallRating", count: { $sum: 1 } } },
            { $sort: { _id: -1 } }
        ]).toArray();

        const ratingsDistribution = [0, 0, 0, 0, 0]; // 5 stars to 1 star
        ratingsData.forEach(item => {
            if (item._id >= 1 && item._id <= 5) {
                ratingsDistribution[5 - item._id] = item.count;
            }
        });

        // Category Ratings Data (Placeholder)
        const categoryRatings = [4.5, 3.8, 4.2, 3.5, 4.0]; 

        res.json({
            ratingsDistribution,
            categoryRatings
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all departments for the admin's institute
// @route   GET /api/admin/departments
exports.getDepartments = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;
    
    const db = req.db;
    try {
        const departments = await db.collection('departments')
            .find({ institute_id: new ObjectId(instituteId) })
            .sort({ name: 1 })
            .toArray();
        res.json(departments);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all faculty for the admin's institute
// @route   GET /api/admin/faculty
exports.getFaculty = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    try {
        const faculty = await db.collection('faculty')
            .find({ institute_id: new ObjectId(instituteId) })
            .sort({ name: 1 })
            .toArray();
        res.json(faculty);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Add a new department
// @route   POST /api/admin/departments
exports.addDepartment = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    const { name } = req.body;
    if (!name) {
        return res.status(400).json({ message: 'Department name is required.' });
    }
    try {
        const existingDepartment = await db.collection('departments').findOne({ name: name, institute_id: new ObjectId(instituteId) });
        if (existingDepartment) {
            return res.status(400).json({ message: 'This department already exists.' });
        }
        const newDepartment = {
            name,
            institute_id: new ObjectId(instituteId),
            createdAt: new Date()
        };
        await db.collection('departments').insertOne(newDepartment);
        res.status(201).json({ message: 'Department added successfully.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Add a new faculty member
// @route   POST /api/admin/faculty
exports.addFaculty = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    const { name, department, year, semester, subject } = req.body;
    try {
        const newFaculty = {
            name,
            department,
            year,
            semester,
            subject,
            institute_id: new ObjectId(instituteId),
            createdAt: new Date()
        };
        await db.collection('faculty').insertOne(newFaculty);
        res.status(201).json({ message: 'Faculty added successfully.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all reviews for the admin's institute
// @route   GET /api/admin/reviews
exports.getInstituteReviews = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    try {
        console.log('🔍 Admin looking for reviews with instituteId:', instituteId);

        // Get all reviews from the database for manual filtering
        const allReviews = await db.collection('reviews').find({}).toArray();
        console.log('📋 Total reviews in database:', allReviews.length);
        allReviews.forEach(r => console.log('📋 Review:', {
            id: r._id,
            instituteId: r.instituteId,
            category: r.category,
            overallRating: r.overallRating,
            createdAt: r.createdAt
        }));

        // Filter reviews manually to see if ObjectId conversion is the issue
        const reviews = allReviews.filter(review => {
            const reviewInstituteId = review.instituteId;
            const adminInstituteId = new ObjectId(instituteId);

            console.log('🔍 Comparing:', {
                reviewInstituteId: reviewInstituteId,
                reviewInstituteIdType: typeof reviewInstituteId,
                adminInstituteId: adminInstituteId,
                adminInstituteIdType: typeof adminInstituteId,
                adminInstituteIdStr: adminInstituteId.toString(),
                reviewInstituteIdStr: reviewInstituteId ? reviewInstituteId.toString() : 'null',
                areEqual: reviewInstituteId && adminInstituteId.toString() === reviewInstituteId.toString()
            });

            return reviewInstituteId && adminInstituteId.toString() === reviewInstituteId.toString();
        });

        console.log('✅ Manual filter result:', reviews.length);

        console.log('✅ Found reviews for institute:', reviews.length);
        console.log('🔍 Admin institute_id:', req.user.institute_id);

        // If no reviews found, let's also check if there are any reviews at all for debugging
        if (reviews.length === 0) {
            console.log('⚠️ No reviews found for this institute. Checking if admin has correct institute_id...');

            // Check if there are any reviews with different institute IDs
            const allInstituteIds = await db.collection('reviews').distinct('instituteId');
            console.log('🏫 All institute IDs in reviews:', allInstituteIds);

            // Check if admin's institute_id exists in any reviews
            const adminInstituteIdStr = req.user.institute_id.toString();
            const hasMatchingReviews = allInstituteIds.some(id => id.toString() === adminInstituteIdStr);
            console.log('🔗 Admin institute_id matches any reviews:', hasMatchingReviews);
        }

        res.json(reviews);
    } catch (err) {
        console.error('❌ Error in getInstituteReviews:', err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Update a department
// @route   PUT /api/admin/departments/:id
exports.updateDepartment = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;
    
    const db = req.db;
    const { name } = req.body;
    const departmentId = req.params.id;

    if (!name) {
        return res.status(400).json({ message: 'Department name is required.' });
    }
    try {
        const result = await db.collection('departments').updateOne(
            { _id: new ObjectId(departmentId), institute_id: new ObjectId(instituteId) },
            { $set: { name: name } }
        );
        if (result.matchedCount === 0) {
            return res.status(404).json({ message: 'Department not found or you do not have permission to edit it.' });
        }
        res.json({ message: 'Department updated successfully.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Update a faculty member
// @route   PUT /api/admin/faculty/:id
exports.updateFaculty = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    const { name, department, year, semester, subject } = req.body;
    const facultyId = req.params.id;
    try {
        const updatedFields = { name, department, year, semester, subject };
        const result = await db.collection('faculty').updateOne(
            { _id: new ObjectId(facultyId), institute_id: new ObjectId(instituteId) },
            { $set: updatedFields }
        );
        if (result.matchedCount === 0) {
            return res.status(404).json({ message: 'Faculty not found or you do not have permission to edit it.' });
        }
        res.json({ message: 'Faculty member updated successfully.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Delete a department
// @route   DELETE /api/admin/departments/:id
exports.deleteDepartment = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    const departmentId = req.params.id;
    try {
        const result = await db.collection('departments').deleteOne({
            _id: new ObjectId(departmentId),
            institute_id: new ObjectId(instituteId)
        });
        if (result.deletedCount === 0) {
            return res.status(404).json({ message: 'Department not found or you do not have permission to delete it.' });
        }
        res.json({ message: 'Department deleted successfully.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Delete a faculty member
// @route   DELETE /api/admin/faculty/:id
exports.deleteFaculty = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    const facultyId = req.params.id;
    try {
        const result = await db.collection('faculty').deleteOne({
            _id: new ObjectId(facultyId),
            institute_id: new ObjectId(instituteId)
        });
        if (result.deletedCount === 0) {
            return res.status(404).json({ message: 'Faculty not found or you do not have permission to delete it.' });
        }
        res.json({ message: 'Faculty member deleted successfully.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// --- STUDENT MANAGEMENT FUNCTIONS ---

// @desc    Get all students for the admin's institute
// @route   GET /api/admin/students
exports.getInstituteStudents = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    try {
        const students = await db.collection('users')
            .find({ 
                institute_id: new ObjectId(instituteId),
                role: 'student' 
            })
            .project({ password: 0 })
            .toArray();
        res.json(students);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Approve a student's registration
// @route   PUT /api/admin/students/:id/approve
exports.approveStudent = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    const studentId = req.params.id;
    try {
        const result = await db.collection('users').updateOne(
            { 
                _id: new ObjectId(studentId), 
                institute_id: new ObjectId(instituteId),
                role: 'student'
            },
            { $set: { isVerified: true } }
        );
        if (result.matchedCount === 0) {
            return res.status(404).json({ message: 'Student not found or not part of your institute.' });
        }
        res.json({ message: 'Student approved successfully.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Delete a student
// @route   DELETE /api/admin/students/:id
exports.deleteStudent = async (req, res) => {
    const instituteId = checkInstituteId(req, res);
    if (!instituteId) return;

    const db = req.db;
    const studentId = req.params.id;
    try {
        const result = await db.collection('users').deleteOne({
            _id: new ObjectId(studentId),
            institute_id: new ObjectId(instituteId),
            role: 'student'
        });
        if (result.deletedCount === 0) {
            return res.status(404).json({ message: 'Student not found or not part of your institute.' });
        }
        res.json({ message: 'Student deleted successfully.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};
