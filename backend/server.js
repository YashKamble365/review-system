// Load environment variables from .env file
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { MongoClient } = require('mongodb');

// --- Route Imports ---
const authRoutes = require('./routes/authRoutes');
const instituteRoutes = require('./routes/instituteRoutes');
const studentRoutes = require('./routes/studentRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const adminRoutes = require('./routes/adminRoutes'); // This is the relevant line
const superAdminRoutes = require('./routes/superAdminRoutes');

const app = express();
const PORT = process.env.PORT || 5005;
const path = require('path');

// --- Middleware ---
app.use(helmet());
app.use(cors());
app.use(express.json());

// Serve static files from frontend directory for development
app.use(express.static(path.join(__dirname, '../frontend')));

// --- Database Connection ---
const uri = process.env.MONGO_URI || "mongodb://localhost:27017/unisach_db";
const client = new MongoClient(uri);

let db;

async function connectDB() {
    try {
        await client.connect();
        db = client.db('unisach_db');
        console.log("Successfully connected to MongoDB.");

        app.use((req, res, next) => {
            req.db = db;
            next();
        });

        // --- Use Routes ---
        console.log('🔗 Setting up API routes...');
        app.use('/api/auth', authRoutes);
        app.use('/api/institutes', instituteRoutes);
        app.use('/api/students', studentRoutes);
        app.use('/api/reviews', reviewRoutes);
        app.use('/api/admin', adminRoutes); // This is the relevant line
        app.use('/api/super-admin', superAdminRoutes);
        console.log('✅ All API routes configured');

        // --- Test Route ---
        app.get('/', (req, res) => {
            res.send('Welcome to the UniSach API! The server is working correctly.');
        });

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
            console.log(`Access it here: http://localhost:${PORT}`);
        });

    } catch (err) {
        console.error("Failed to connect to MongoDB", err);
        process.exit(1);
    }
}

// --- Start the Server ---
connectDB();
