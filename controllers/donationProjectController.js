const DonationProject = require('../models/DonationProject');
const Transaction = require('../models/Transaction');
const path = require('path');
const fs = require('fs');

exports.createProject = async (req, res) => {
    try {
        const { title, description, targetAmount } = req.body;
        
        let imagePath = req.file ? `/uploads/projects/${req.file.filename}` : '';

        const project = new DonationProject({
            title,
            description,
            targetAmount,
            image: imagePath
        });

        await project.save();
        res.status(201).json({ message: 'Project created successfully', project });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getAllProjects = async (req, res) => {
    try {
        const projects = await DonationProject.find();
        res.status(200).json(projects);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getProjectById = async (req, res) => {
    try {
        const project = await DonationProject.findById(req.params.id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }
        res.status(200).json(project);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.updateProject = async (req, res) => {
    try {
        const { title, description, targetAmount, isActive } = req.body;
        const project = await DonationProject.findById(req.params.id);
        
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        if (title) project.title = title;
        if (description) project.description = description;
        if (targetAmount) project.targetAmount = targetAmount;
        if (isActive !== undefined) project.isActive = isActive;
        
        if (req.file) {
            // Delete old image if exists
            if (project.image) {
                const oldImagePath = path.join(__dirname, '..', 'public', project.image);
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }
            project.image = `/uploads/projects/${req.file.filename}`;
        }

        project.updatedAt = Date.now();
        await project.save();
        
        res.status(200).json({ message: 'Project updated successfully', project });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.deleteProject = async (req, res) => {
    try {
        const project = await DonationProject.findById(req.params.id);
        
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        // Delete associated transactions
        await Transaction.deleteMany({ projectId: project._id });

        // Delete project image if exists
        if (project.image) {
            const imagePath = path.join(__dirname, '..', 'public', project.image);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        // Delete the project
        await DonationProject.findByIdAndDelete(req.params.id);

        res.status(200).json({ message: 'Project deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getProjectTransactions = async (req, res) => {
    try {
        const transactions = await Transaction.find({ projectId: req.params.projectId })
            .populate('userId', 'name email')
            .sort({ date: -1 });
        
        res.status(200).json(transactions);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getProjectStats = async (req, res) => {
    try {
        const project = await DonationProject.findById(req.params.projectId);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        const transactions = await Transaction.find({ 
            projectId: req.params.projectId,
            status: 'completed'
        });

        const totalDonations = transactions.reduce((sum, txn) => sum + txn.amount, 0);
        const donationCount = transactions.length;
        const progressPercentage = (totalDonations / project.targetAmount) * 100;

        res.status(200).json({
            project,
            totalDonations,
            donationCount,
            progressPercentage,
            remainingAmount: project.targetAmount - totalDonations
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


// Get all active and incomplete donation projects
exports.getActiveIncompleteProjects = async (req, res) => {
  try {
    const projects = await DonationProject.find({
      isActive: true,
      $expr: { $lt: ["$currentAmount", "$targetAmount"] }
    });

    res.status(200).json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
