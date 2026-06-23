const mongoose = require('mongoose');

const itinerarySchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: String,
    destination: String,
    days: Number,
    budget: String,
    travelStyle: String,
    interests: [String],
    groupType: String,
    transportation: String,
    plan: {
        summary: String,
        days: [{
            day: Number,
            schedule: [{
                time: String,
                activity: String,
                location: String,
                estimatedTravelTime: String,
                cost: String
            }],
            meals: {
                breakfast: String,
                lunch: String,
                dinner: String
            }
        }],
        budgetBreakdown: Object
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Itinerary', itinerarySchema);