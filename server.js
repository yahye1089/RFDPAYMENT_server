// server.js
const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const userRoutes = require('./routes/userRoutes');
const transactionRoutes = require('./routes/transactionRoutes');
// Add these to your existing server.js
const donationProjectRoutes = require('./routes/donationProjectRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

const path = require('path');

dotenv.config();


const app = express();
const port = process.env.PORT || 5000;

app.use(cors({
    origin: '*',
  }));
// Middleware to parse JSON and form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (for uploaded images)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// Add this line with your other app.use() calls
app.use('/api/projects', donationProjectRoutes);

// Update your uploads directory to include projects subfolder
app.use('/uploads/projects', express.static(path.join(__dirname, 'uploads/projects')));

mongoose.connect(process.env.MONGO_URI).then(() => console.log('MongoDB connected')).catch(err => console.error(err));

app.use('/api/users', userRoutes);

app.use('/api/transactions', transactionRoutes);

app.use('/api/dashboard', dashboardRoutes);



app.listen(port, () => console.log(`Server running on port ${port}`));
