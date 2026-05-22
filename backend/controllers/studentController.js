const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');

// @desc    Register a new student
// @route   POST /api/students/register
exports.registerStudent = async (req, res) => {
    // --- UPDATED: Added semester ---
    const { name, email, password, instituteId, department, year, semester } = req.body;
    const db = req.db;

    try {
        // 1. Check for missing fields
        if (!name || !email || !password || !instituteId || !department || !year || !semester) {
            return res.status(400).json({ message: "Please fill out all required fields." });
        }

        // 2. Check if user already exists
        const existingUser = await db.collection('users').findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "A user with this email already exists." });
        }

        // 3. Hash the password for security
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // 4. Create the new user document
        const newUser = {
            name,
            email,
            password: hashedPassword,
            role: 'student',
            institute_id: new ObjectId(instituteId),
            department,
            year,
            semester, // --- Added this line ---
            isVerified: false,
            createdAt: new Date()
        };

        // 5. Insert the new user into the database
        const result = await db.collection('users').insertOne(newUser);

        // 6. Create a JWT for immediate login
        const payload = {
            user: {
                id: result.insertedId,
                role: 'student'
            }
        };

        jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '5h' },
            (err, token) => {
                if (err) throw err;
                res.status(201).json({ token });
            }
        );

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get student statistics
// @route   GET /api/students/stats
exports.getStudentStats = async (req, res) => {
    const db = req.db;
    const userId = req.user.id;

    try {
        console.log('📊 Getting student stats for user:', userId);

        // Count reviews submitted by this student
        const reviewsSubmitted = await db.collection('reviews').countDocuments({ studentId: new ObjectId(userId) });

        res.json({
            reviewsSubmitted
        });

    } catch (err) {
        console.error('❌ Error getting student stats:', err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get institute information for a student
// @route   GET /api/students/institute/:instituteId
exports.getStudentInstitute = async (req, res) => {
    const db = req.db;
    const { instituteId } = req.params;

    try {
        console.log('🏫 Getting institute info for ID:', instituteId);

        const institute = await db.collection('institutes').findOne(
            { _id: new ObjectId(instituteId) },
            { projection: { name: 1, location: 1, website: 1 } }
        );

        if (!institute) {
            return res.status(404).json({ message: 'Institute not found' });
        }

        res.json(institute);

    } catch (err) {
        console.error('❌ Error getting institute info:', err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all reviews submitted by the student
// @route   GET /api/students/reviews
exports.getStudentReviews = async (req, res) => {
    const db = req.db;
    const userId = req.user.id;

    try {
        console.log('📝 Getting reviews for student:', userId);

        const reviews = await db.collection('reviews').aggregate([
            { $match: { studentId: new ObjectId(userId) } },
            {
                $lookup: {
                    from: 'institutes',
                    localField: 'instituteId',
                    foreignField: '_id',
                    as: 'instituteInfo'
                }
            },
            { $unwind: '$instituteInfo' },
            {
                $project: {
                    _id: 1,
                    overallRating: 1,
                    department: 1,
                    comments: 1,
                    status: 1,
                    createdAt: 1,
                    instituteName: '$instituteInfo.name'
                }
            },
            { $sort: { createdAt: -1 } }
        ]).toArray();

        res.json(reviews);

    } catch (err) {
        console.error('❌ Error getting student reviews:', err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Update student profile
// @route   PUT /api/students/profile
exports.updateStudentProfile = async (req, res) => {
    const db = req.db;
    const userId = req.user.id;
    const { name, department, year, semester } = req.body;

    try {
        console.log('📝 Updating profile for student:', userId);

        // Build update object with only provided fields
        const updateFields = {};
        if (name) updateFields.name = name;
        if (department) updateFields.department = department;
        if (year) updateFields.year = year;
        if (semester) updateFields.semester = semester;

        if (Object.keys(updateFields).length === 0) {
            return res.status(400).json({ message: 'No fields to update' });
        }

        const result = await db.collection('users').updateOne(
            { _id: new ObjectId(userId) },
            { $set: updateFields }
        );

        if (result.modifiedCount === 0) {
            return res.status(404).json({ message: 'Student not found or no changes made' });
        }

        // Get updated user data
        const updatedUser = await db.collection('users').findOne(
            { _id: new ObjectId(userId) },
            { projection: { password: 0 } } // Exclude password from response
        );

        res.json({
            message: 'Profile updated successfully',
            user: updatedUser
        });

    } catch (err) {
        console.error('❌ Error updating student profile:', err.message);
        res.status(500).send('Server Error');
    }
};
