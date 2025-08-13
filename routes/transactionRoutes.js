// routes/transactionRoutes.js
const express = require('express');
const { createTransaction, getUserTransactions, getTransactionStats, requestEmailOtp, getAllTransactions, getTransactionReport } = require('../controllers/transactionController');


const router = express.Router();


// Route to request OTP via email
router.post("/request-email-otp", requestEmailOtp);

// Route to create transaction after OTP verification
router.post("/create-transaction", createTransaction);
router.get('/get-by-user-id/:userId', getUserTransactions);
// Get transaction statistics
router.get("/stats/:userId", getTransactionStats);
// New route for admin
router.get('/', getAllTransactions);


// Add this line to the existing router
router.get('/report', getTransactionReport);
module.exports = router;
