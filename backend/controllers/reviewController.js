const { ObjectId } = require('mongodb');

// @desc    Submit a new review
// @route   POST /api/reviews/submit
// @access  Private (Students only)
exports.submitReview = async (req, res) => {
    const db = req.db;
    const { 
        category, 
        ratings, 
        overallRating, 
        studentStatus, 
        reviewText, 
        instituteId,
        departmentId,
        facultyId 
    } = req.body;

    try {
        // Validate required fields
        if (!category || !ratings || !overallRating || !studentStatus || !instituteId) {
            return res.status(400).json({ message: "Please fill out all required fields." });
        }

        // Get user info from auth middleware
        const userId = req.user.id;
        const user = await db.collection('users').findOne({ _id: new ObjectId(userId) });
        
        if (!user || user.role !== 'student') {
            return res.status(403).json({ message: "Only students can submit reviews." });
        }

        // Create review object
        const newReview = {
            studentId: new ObjectId(userId),
            instituteId: new ObjectId(instituteId),
            category,
            ratings: ratings || {},
            overallRating: parseInt(overallRating),
            studentStatus,
            reviewText: reviewText || '',
            departmentId: departmentId ? new ObjectId(departmentId) : null,
            facultyId: facultyId ? new ObjectId(facultyId) : null,
            isAnonymous: true, // All reviews are anonymous
            isVerified: true, // Students are verified through registration
            status: 'published', // Auto-publish for now
            helpful: 0,
            notHelpful: 0,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        // Insert review
        const result = await db.collection('reviews').insertOne(newReview);

        // Update institute's average rating
        await updateInstituteAverageRating(db, instituteId);

        res.status(201).json({ 
            message: "Review submitted successfully!",
            reviewId: result.insertedId
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get reviews for a specific institute
// @route   GET /api/reviews/institute/:instituteId
// @access  Public
exports.getInstituteReviews = async (req, res) => {
    const db = req.db;
    const { instituteId } = req.params;
    const { category, page = 1, limit = 10 } = req.query;

    try {
        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        // Build query
        let query = { instituteId: new ObjectId(instituteId), status: 'published' };
        if (category && category !== 'all') {
            query.category = category;
        }

        // Get reviews with student info (without personal details for anonymity)
        const reviews = await db.collection('reviews')
            .aggregate([
                { $match: query },
                {
                    $lookup: {
                        from: 'users',
                        localField: 'studentId',
                        foreignField: '_id',
                        as: 'studentInfo'
                    }
                },
                { $unwind: '$studentInfo' },
                {
                    $project: {
                        'studentInfo.password': 0,
                        'studentInfo.email': 0
                    }
                },
                { $sort: { createdAt: -1 } },
                { $skip: skip },
                { $limit: parseInt(limit) }
            ])
            .toArray();

        // Get total count for pagination
        const totalReviews = await db.collection('reviews').countDocuments(query);

        res.json({
            reviews,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(totalReviews / parseInt(limit)),
                totalReviews,
                hasNext: skip + reviews.length < totalReviews,
                hasPrev: parseInt(page) > 1
            }
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get review summary for an institute
// @route   GET /api/reviews/institute/:instituteId/summary
// @access  Public
exports.getInstituteReviewSummary = async (req, res) => {
    const db = req.db;
    const { instituteId } = req.params;

    try {
        const reviews = await db.collection('reviews')
            .find({ instituteId: new ObjectId(instituteId), status: 'published' })
            .toArray();

        if (reviews.length === 0) {
            return res.json({
                totalReviews: 0,
                averageRating: 0,
                categoryBreakdown: {},
                recentTrends: []
            });
        }

        // Calculate average rating
        const averageRating = reviews.reduce((sum, review) => sum + review.overallRating, 0) / reviews.length;

        // Category breakdown
        const categoryStats = {};
        reviews.forEach(review => {
            if (!categoryStats[review.category]) {
                categoryStats[review.category] = {
                    count: 0,
                    totalRating: 0,
                    averageRating: 0
                };
            }
            categoryStats[review.category].count++;
            categoryStats[review.category].totalRating += review.overallRating;
        });

        // Calculate averages for each category
        Object.keys(categoryStats).forEach(category => {
            categoryStats[category].averageRating = 
                categoryStats[category].totalRating / categoryStats[category].count;
        });

        // Recent trends (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const recentReviews = reviews.filter(review => review.createdAt >= thirtyDaysAgo);
        const recentAverage = recentReviews.length > 0 
            ? recentReviews.reduce((sum, review) => sum + review.overallRating, 0) / recentReviews.length
            : 0;

        res.json({
            totalReviews: reviews.length,
            averageRating: Math.round(averageRating * 10) / 10,
            categoryBreakdown: categoryStats,
            recentTrends: {
                recentAverage: Math.round(recentAverage * 10) / 10,
                recentCount: recentReviews.length
            }
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Mark review as helpful/not helpful
// @route   POST /api/reviews/:reviewId/:action
// @access  Private
exports.markReviewHelpful = async (req, res) => {
    const db = req.db;
    const { reviewId, action } = req.params; // action: 'helpful' or 'notHelpful'

    try {
        const userId = req.user.id;
        
        // Check if user already voted
        const existingVote = await db.collection('review_votes').findOne({
            reviewId: new ObjectId(reviewId),
            userId: new ObjectId(userId)
        });

        if (existingVote) {
            return res.status(400).json({ message: "You have already voted on this review." });
        }

        // Add vote
        await db.collection('review_votes').insertOne({
            reviewId: new ObjectId(reviewId),
            userId: new ObjectId(userId),
            action,
            createdAt: new Date()
        });

        // Update review counts
        const updateField = action === 'helpful' ? 'helpful' : 'notHelpful';
        await db.collection('reviews').updateOne(
            { _id: new ObjectId(reviewId) },
            { $inc: { [updateField]: 1 } }
        );

        res.json({ message: `Review marked as ${action}.` });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get user's reviews
// @route   GET /api/reviews/my-reviews
// @access  Private (Students only)
exports.getMyReviews = async (req, res) => {
    const db = req.db;
    const userId = req.user.id;

    try {
        const reviews = await db.collection('reviews')
            .find({ studentId: new ObjectId(userId) })
            .sort({ createdAt: -1 })
            .toArray();

        res.json(reviews);

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// Helper function to update institute average rating
async function updateInstituteAverageRating(db, instituteId) {
    const reviews = await db.collection('reviews')
        .find({ instituteId: new ObjectId(instituteId), status: 'published' })
        .toArray();

    if (reviews.length > 0) {
        const averageRating = reviews.reduce((sum, review) => sum + review.overallRating, 0) / reviews.length;
        
        await db.collection('institutes').updateOne(
            { _id: new ObjectId(instituteId) },
            { 
                $set: { 
                    averageRating: Math.round(averageRating * 10) / 10,
                    totalReviews: reviews.length 
                }
            }
        );
    }
}
