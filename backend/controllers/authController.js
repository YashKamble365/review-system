const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { ObjectId } = require('mongodb');

// @desc    Authenticate a user (student, admin, or super admin) and get token
// @route   POST /api/auth/login
exports.loginUser = async (req, res) => {
    console.log('🔐 BACKEND LOGIN ATTEMPT');
    console.log('📧 Request body:', req.body);
    console.log('🌐 Request headers:', req.headers);

    const { email, password } = req.body;
    const db = req.db;

    console.log('📧 Email received:', email);
    console.log('🔑 Password received:', password ? '[PROVIDED]' : '[NOT PROVIDED]');

    try {
        // 1. Check if user exists
        console.log('🔍 Searching for user in database...');
        const user = await db.collection('users').findOne({ email });

        if (!user) {
            console.error('❌ User not found in database');
            console.log('🔍 Available users in database:');
            const allUsers = await db.collection('users').find({}, { email: 1, role: 1 }).toArray();
            console.log('Available emails:', allUsers.map(u => u.email));
            return res.status(400).json({ message: 'Invalid credentials. Please check your email and password.' });
        }

        console.log('✅ User found:', {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        });

        // 2. Check if the institute is approved (for institute admins)
        if (user.role === 'institute_admin') {
            console.log('🏫 Checking institute approval status...');
            const institute = await db.collection('institutes').findOne({ _id: user.institute_id });

            if (!institute) {
                console.error('❌ Institute not found for user');
                return res.status(403).json({ message: 'Institute not found. Please contact support.' });
            }

            console.log('🏫 Institute found:', {
                id: institute._id,
                name: institute.name,
                status: institute.status
            });

            if (institute.status !== 'approved') {
                console.error('❌ Institute not approved');
                return res.status(403).json({ message: 'Your institute has not been approved yet. Please contact support.' });
            }

            console.log('✅ Institute is approved');
        }

        // 3. Compare the provided password with the stored hashed password
        console.log('🔐 Comparing passwords...');
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            console.error('❌ Password does not match');
            console.log('🔑 Stored hash:', user.password);
            return res.status(400).json({ message: 'Invalid credentials. Please check your email and password.' });
        }

        console.log('✅ Password matched successfully');

        // 4. Create a JWT payload with user ID and role
        const payload = {
            user: {
                id: user._id.toString(), // Convert ObjectId to string
                role: user.role
            }
        };

        console.log('🎫 JWT payload:', payload);

        console.log('🎫 Creating JWT token...');
        console.log('🔑 JWT_SECRET exists:', process.env.JWT_SECRET ? 'YES' : 'NO');
        console.log('⏰ Token expiration: 8h');

        // 5. Sign the token and send it back
        jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '8h' }, // Token is valid for 8 hours
            (err, token) => {
                if (err) {
                    console.error('❌ JWT signing error:', err);
                    throw err;
                }

                console.log('✅ JWT token created successfully');
                console.log('🔑 Token length:', token.length);
                console.log('📦 Sending response to client...');

                // Send the token and user role to the frontend
                res.json({
                    token,
                    user: {
                        id: user._id,
                        name: user.name,
                        email: user.email,
                        role: user.role,
                        department: user.department,
                        year: user.year,
                        semester: user.semester,
                        institute_id: user.institute_id
                    }
                });

                console.log('✅ Login response sent successfully');
            }
        );

    } catch (err) {
        console.error('💥 SERVER ERROR OCCURRED:');
        console.error('🔥 Error name:', err.name);
        console.error('🔥 Error message:', err.message);
        console.error('🔥 Error stack:', err.stack);
        console.error('🔥 Error code:', err.code);
        res.status(500).send('Server Error');
    }
};

// @desc    Get current user data
// @route   GET /api/auth/me
exports.getCurrentUser = async (req, res) => {
    const db = req.db;
    const userId = req.user.id;

    try {
        console.log('👤 Getting current user data for ID:', userId);

        const user = await db.collection('users').findOne(
            { _id: new ObjectId(userId) },
            { projection: { password: 0 } } // Exclude password from response
        );

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        console.log('✅ Current user data retrieved successfully');
        res.json({ user });

    } catch (err) {
        console.error('❌ Error getting current user:', err.message);
        res.status(500).send('Server Error');
    }
};
