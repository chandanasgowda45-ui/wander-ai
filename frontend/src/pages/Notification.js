const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    emergencyEventId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmergencyEvent' },
    contactName: String,
    contactPhone: String,
    message: String,
    status: { type: String, enum: ['sent', 'failed'], default: 'sent' },
    sentAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Notification', notificationSchema);