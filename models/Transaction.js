
const mongoose = require('mongoose');
const transactionSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'DonationProject' },
    amount: { type: Number, required: true },
    date: { type: Date, default: Date.now },
    merchant: { type: String, required: true, default: "evc-plus"  },
    status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' }
});

module.exports = mongoose.model('Transaction', transactionSchema);