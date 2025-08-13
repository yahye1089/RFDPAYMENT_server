// controllers/userController.js
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');

exports.register = async (req, res) => {
    try {
    
        const { name, email, phone, rfidTag, password } = req.body;

        // Handle image upload
     
       let imagePath = req.file ? `/uploads/${req.file.filename}` : '';

        const hashedPassword = await bcrypt.hash(password, 10);

      
        const user = new User({ name, email, phone, rfidTag, password: hashedPassword, image: imagePath });
        await user.save();
        res.status(201).json({ message: 'User registered successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getUserById = async (req, res) => {
    try {
        const userId = req.params.id;

        // Find user by ID
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.update = async (req, res) => {
    try {
        const { name, email, phone, rfidTag } = req.body;
        const userId = req.params.userId;

        // Find user by ID
        let user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Only update fields if provided
        if (name) user.name = name;
        if (email) user.email = email;
        if (phone) user.phone = phone;
        if (rfidTag) user.rfidTag = rfidTag;
        
        

        // Only update the image if a new file is uploaded
        if (req.file) {
            user.image = `/uploads/${req.file.filename}`;
        }

        // Save updated user
        await user.save();
        res.status(200).json({ message: "Profile updated successfully", user });

    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) return res.status(404).json({ message: 'User not found' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.status(200).json({ message: 'Login successful', token, user });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.authenticateRFID = async (req, res) => {
    try {
        const { rfidTag } = req.body;
        const user = await User.findOne({ rfidTag });
        if (!user) return res.status(404).json({ message: 'User not found' });

        // Generate OTP (for simplicity, use a random 6-digit number)
        const otp = Math.floor(100000 + Math.random() * 900000);
        console.log(`OTP for ${user.email}: ${otp}`); // Replace with actual email/SMS service

        res.status(200).json({ message: 'OTP sent to registered contact' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};