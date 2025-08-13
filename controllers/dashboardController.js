const User = require('../models/User');
const DonationProject = require('../models/DonationProject');
const Transaction = require('../models/Transaction');
const mongoose = require('mongoose');

exports.getAdminDashboardStats = async (req, res) => {
  try {
    // Total counts
    const totalUsers = await User.countDocuments({ userType: 'user' });
    const totalProjects = await DonationProject.countDocuments();
    const totalDonations = await Transaction.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]);
    const totalDonationAmount = totalDonations[0]?.total || 0;

    // Donations by month (last 6 months)
    const monthlyDonations = await Transaction.aggregate([
      {
        $match: {
          status: 'completed',
          date: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 6)) }
        }
      },
      {
        $group: {
          _id: { month: { $month: "$date" }, year: { $year: "$date" } },
          total: { $sum: "$amount" }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } }
    ]);

    // Donations by project
    const donationsByProject = await Transaction.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: "$projectId",
          total: { $sum: "$amount" }
        }
      },
      {
        $lookup: {
          from: "donationprojects",
          localField: "_id",
          foreignField: "_id",
          as: "project"
        }
      },
      { $unwind: "$project" },
      {
        $project: {
          _id: 0,
          project: "$project.title",
          total: 1
        }
      }
    ]);

    // Active vs Inactive projects
    const projectStatusCounts = await DonationProject.aggregate([
      {
        $group: {
          _id: "$isActive",
          count: { $sum: 1 }
        }
      }
    ]);

    // Completed vs Failed Transactions
    const transactionStatusCounts = await Transaction.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      totalUsers,
      totalProjects,
      totalDonationAmount,
      monthlyDonations,
      donationsByProject,
      projectStatusCounts,
      transactionStatusCounts
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load dashboard stats', error: error.message });
  }
};
