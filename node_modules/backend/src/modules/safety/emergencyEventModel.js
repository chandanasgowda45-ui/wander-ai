const mongoose = require('mongoose');

const EmergencyEventSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        },

        location: {
            lat: {
                type: Number,
                required: true
            },

            lng: {
                type: Number,
                required: true
            },

            address: {
                type: String,
                default: ''
            }
        },

        status: {
            type: String,
            enum: ['active', 'resolved'],
            default: 'active'
        },

        resolvedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model('EmergencyEvent', EmergencyEventSchema);