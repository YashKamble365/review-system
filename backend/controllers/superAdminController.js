const { ObjectId } = require('mongodb');

// --- (Existing functions like getDashboardStats, getPendingInstitutes, etc. remain here) ---

// @desc    Get dashboard stats (totals for institutes, students, etc.)
exports.getDashboardStats = async (req, res) => {
    const db = req.db;
    try {
        const totalInstitutes = await db.collection('institutes').countDocuments();
        const totalStudents = await db.collection('users').countDocuments({ role: 'student' });
        const totalReviews = await db.collection('reviews').countDocuments();
        const pendingApprovals = await db.collection('institutes').countDocuments({ status: 'pending_approval' });

        res.json({
            totalInstitutes,
            totalStudents,
            totalReviews,
            pendingApprovals
        });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all institutes pending approval
exports.getPendingInstitutes = async (req, res) => {
    const db = req.db;
    try {
        const pendingInstitutes = await db.collection('institutes').aggregate([
            { $match: { status: 'pending_approval' } },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: 'institute_id',
                    as: 'adminInfo'
                }
            },
            { $unwind: '$adminInfo' },
            {
                $project: {
                    name: 1,
                    location: 1,
                    website: 1,
                    description: 1,
                    adminEmail: '$adminInfo.email'
                }
            }
        ]).toArray();
        
        res.json(pendingInstitutes);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Get all institutes (approved, pending, etc.)
exports.getAllInstitutes = async (req, res) => {
    const db = req.db;
    try {
        const institutes = await db.collection('institutes').aggregate([
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: 'institute_id',
                    as: 'adminInfo'
                }
            },
            { $unwind: '$adminInfo' },
            {
                $project: {
                    name: 1,
                    location: 1,
                    status: 1,
                    adminEmail: '$adminInfo.email'
                }
            }
        ]).toArray();
        res.json(institutes);
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Approve an institute
exports.approveInstitute = async (req, res) => {
    const db = req.db;
    const { instituteId } = req.params;
    try {
        const result = await db.collection('institutes').updateOne(
            { _id: new ObjectId(instituteId) },
            { $set: { status: 'approved' } }
        );
        if (result.modifiedCount === 0) {
            return res.status(404).json({ message: 'Institute not found or already approved.' });
        }
        res.json({ message: 'Institute approved successfully.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};

// @desc    Reject an institute
exports.rejectInstitute = async (req, res) => {
    const db = req.db;
    const { instituteId } = req.params;
    try {
        const result = await db.collection('institutes').updateOne(
            { _id: new ObjectId(instituteId) },
            { $set: { status: 'rejected' } }
        );
        if (result.modifiedCount === 0) {
            return res.status(404).json({ message: 'Institute not found.' });
        }
        res.json({ message: 'Institute rejected successfully.' });
    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};


// --- UPDATED: Get platform analytics data for charts ---
exports.getPlatformAnalytics = async (req, res) => {
    const db = req.db;
    try {
        // Helper function to generate monthly labels for the last 6 months
        const getLastSixMonths = () => {
            const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            let labels = [];
            let date = new Date();
            for (let i = 0; i < 6; i++) {
                labels.push(months[date.getMonth()]);
                date.setMonth(date.getMonth() - 1);
            }
            return labels.reverse();
        };

        // Helper function to process aggregation results
        const processGrowthData = (dbResult, labels) => {
            const monthMap = new Map(labels.map(label => [label, 0]));
            const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            
            dbResult.forEach(item => {
                const monthName = months[item._id.month - 1];
                if (monthMap.has(monthName)) {
                    monthMap.set(monthName, item.count);
                }
            });
            return Array.from(monthMap.values());
        };

        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        // Aggregation pipeline to count new documents per month
        const monthlyCountsPipeline = [
            { $match: { createdAt: { $gte: sixMonthsAgo } } },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } }
        ];

        const instituteGrowthResult = await db.collection('institutes').aggregate(monthlyCountsPipeline).toArray();
        const studentGrowthResult = await db.collection('users').aggregate([
            { $match: { role: 'student', createdAt: { $gte: sixMonthsAgo } } },
            ...monthlyCountsPipeline.slice(1) // Reuse the group and sort stages
        ]).toArray();

        const labels = getLastSixMonths();
        const instituteData = processGrowthData(instituteGrowthResult, labels);
        const studentData = processGrowthData(studentGrowthResult, labels);

        res.json({
            instituteGrowth: { labels, data: instituteData },
            studentGrowth: { labels, data: studentData }
        });

    } catch (err) {
        console.error(err.message);
        res.status(500).send('Server Error');
    }
};
