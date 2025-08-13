// controllers/transactionController.js

const moment = require("moment");
const Transaction = require("../models/Transaction");
const User = require("../models/User");
const { payByWaafiPay } = require("../paymentEvc");
const dotenv = require("dotenv");
const { sendEmailOtp, verifyEmailOtp } = require("../utils/emailOtpService");
const DonationProject = require("../models/DonationProject");

dotenv.config();

// Request OTP before payment
exports.requestEmailOtp = async (req, res) => {
    try {
        const { rfidTag } = req.body;

        // Find user by RFID Tag
        const user = await User.findOne({ rfidTag });
        if (!user) return res.status(404).json({ message: "User not found" });

        // Send OTP to user's email
        const otpSent = await sendEmailOtp(user.email, user.phone);
        if (!otpSent) {
            return res.status(500).json({ message: "Failed to send OTP" });
        }

        res.status(200).json({ message: "OTP sent successfully to email" });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Create transaction after OTP verification
// Update your existing createTransaction function in transactionController.js
exports.createTransaction = async (req, res) => {
    try {
        const { rfidTag, amount, otp, projectId } = req.body;

        // Find user by RFID Tag
        const user = await User.findOne({ rfidTag });
        if (!user) return res.status(404).json({ message: "User not found" });

        // Verify OTP before proceeding with payment
        const isOtpValid = await verifyEmailOtp(user.email, otp);
        if (!isOtpValid) {
            return res.status(400).json({ message: "Invalid or expired OTP" });
        }

        // If projectId is provided, validate the project
        let project = null;
        if (projectId) {
            project = await DonationProject.findById(projectId);
            if (!project || !project.isActive) {
                return res.status(404).json({ message: 'Project not found or inactive' });
            }
        }

        // Proceed with payment after OTP verification
        const waafiResponse = await payByWaafiPay({
            phone: user.phone,
            amount: amount,
            merchantUid: process.env.merchantUid,
            apiUserId: process.env.apiUserId,
            apiKey: process.env.apiKey,
        });

        if (waafiResponse.status) {
            const transactionData = { 
                userId: user._id, 
                amount,
                status: 'completed',
                merchant:  'evc-plus'
            };

            // Add projectId if this is a donation
            if (projectId) {
                transactionData.projectId = projectId;
            }

            const transaction = new Transaction(transactionData);
            await transaction.save();
            
            // Update project current amount if this is a donation
            if (projectId && project) {
                project.currentAmount += amount;
                await project.save();
            }
            
            res.status(201).json({ 
                message: projectId ? "Donation successful" : "Transaction successful", 
                transaction 
            });
        } else {
            return res.status(400).send({
                status: "failed",
                message: waafiResponse.error ?? "Payment Failed, Try Again",
            });
        }

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


exports.getUserTransactions = async (req, res) => {
    try {
       
        const { userId } = req.params;
       
        const transactions = await Transaction.find({ userId }).sort({ date: -1 });
    
        res.status(200).json(transactions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


exports.getTransactionStats = async (req, res) => {
    try {
        const { userId } = req.params;

        // Fetch all transactions for the user
        const transactions = await Transaction.find({ userId });

        // Total transaction amount
        const totalAmount = transactions.reduce((sum, txn) => sum + txn.amount, 0);

        // This week's transactions
        const startOfWeek = moment().startOf('week');
        const weeklyAmount = transactions
            .filter(txn => moment(txn.date).isAfter(startOfWeek))
            .reduce((sum, txn) => sum + txn.amount, 0);

        // This month's transactions
        const startOfMonth = moment().startOf('month');
        const monthlyAmount = transactions
            .filter(txn => moment(txn.date).isAfter(startOfMonth))
            .reduce((sum, txn) => sum + txn.amount, 0);

        // Get last 10 transactions
        const lastTenTransactions = await Transaction.find({ userId })
            .sort({ date: -1 })
            .limit(10);

        res.status(200).json({
            totalAmount,
            weeklyAmount,
            monthlyAmount,
            lastTenTransactions,
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};



// Get all transactions with populated user and project data
exports.getAllTransactions = async (req, res) => {
    try {
        const { projectId, status, startDate, endDate } = req.query;
        
        // Build query object
        const query = {};
        
        if (projectId) {
            query.projectId = projectId;
        }
        
        if (status) {
            query.status = status;
        }
        
        if (startDate && endDate) {
            query.date = {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            };
        }
        
        const transactions = await Transaction.find(query)
            .populate({
                path: 'userId',
                select: 'name email phone rfidTag'
            })
            .populate({
                path: 'projectId',
                select: 'title'
            })
            .sort({ date: -1 });
            
        res.status(200).json(transactions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// controllers/transactionController.js
exports.getTransactionReport = async (req, res) => {
    try {
        const { range, start, end } = req.query;

        let startDate, endDate;
        const today = moment().endOf('day');

        switch (range) {
            case 'week':
                startDate = moment().startOf('week');
                endDate = today;
                break;
            case 'month':
                startDate = moment().startOf('month');
                endDate = today;
                break;
            case 'year':
                startDate = moment().startOf('year');
                endDate = today;
                break;
            case 'custom':
                if (!start || !end) {
                    return res.status(400).json({ message: "Please provide start and end dates for custom range." });
                }
                startDate = moment(start).startOf('day');
                endDate = moment(end).endOf('day');
                break;
            case 'all':
            default:
                startDate = null;
                endDate = null;
                break;
        }

        const query = {};
        if (startDate && endDate) {
            query.date = { $gte: startDate.toDate(), $lte: endDate.toDate() };
        }

        const transactions = await Transaction.find(query)
            .populate('userId', 'name email phone')
            .populate('projectId', 'title')
            .sort({ date: -1 });

        const totalAmount = transactions.reduce((sum, txn) => sum + txn.amount, 0);
        const totalCount = transactions.length;

        res.status(200).json({
            totalCount,
            totalAmount,
            transactions
        });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
