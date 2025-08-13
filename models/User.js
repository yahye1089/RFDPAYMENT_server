// models/User.js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true, unique: true },
    rfidTag: { type: String,  unique: true },
    password: { type: String, required: true }, 
    userType: { type: String, enum: ['user', 'admin'], default: 'user' },
    otp: { type: String, default: null },
    otpExpiresAt: { type: Date, default: null },
    image: { type: String, default: '' }
});

module.exports = mongoose.model('User', userSchema);