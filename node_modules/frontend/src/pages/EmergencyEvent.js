const mongoose = require('mongoose');

const emergencyEventSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true },
    status: { type: String, enum: ['active', 'resolved'], default: 'active' },
    initialLocation: String,
    initialCoords: {
        lat: Number,
        lng: Number
    },
    trackingPoints: [{
        lat: Number,
        lng: Number,
        timestamp: Date
    }],
    resolvedAt: Date,
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('EmergencyEvent', emergencyEventSchema);