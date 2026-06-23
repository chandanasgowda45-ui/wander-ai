const Itinerary = require('./itineraryModel');
const User = require('../auth/userModel');
const aiService = require('../../pages/aiService'); // Reusing existing AI service

exports.generateItinerary = async (req, res) => {
    try {
        const { city, days, budget, style, interests, groupType, transport, coords, addressString } = req.body;
        const user = await User.findById(req.user.id);

        const systemPrompt = `
      You are an elite AI Travel Planner. Generate a high-detail ${days}-day itinerary for ${city}.
      User Context:
      - Name: ${user.name}
      - Preferred Language: ${user.preferredLanguage}
      - Current GPS: ${addressString}
      - Favorites: ${user.favoritePlaces.map(p => p.name).join(', ')}
      - Search History: ${user.searchHistory.join(', ')}
      
      Inputs:
      - Budget: ${budget}
      - Style: ${style}
      - Group: ${groupType}
      - Transportation: ${transport}
      - Interests: ${interests.join(', ')}

      Guidelines:
      1. Incorporate User Favorites if they are in or near ${city}.
      2. Provide specific locations and realistic travel times.
      3. Return ONLY a JSON object.

      Format:
      {
        "title": "Exciting trip to ${city}",
        "summary": "Short overview",
        "days": [{
          "day": 1,
          "schedule": [{ "time": "09:00", "activity": "Name", "location": "Address", "estimatedTravelTime": "20m", "cost": "$10" }],
          "meals": { "breakfast": "Place A", "lunch": "Place B", "dinner": "Place C" }
        }],
        "budgetBreakdown": { "accommodation": "$X", "food": "$Y", "activities": "$Z" }
      }
    `.trim();

        const messages = [{ role: "system", content: systemPrompt }];
        const plan = await aiService.generateChatResponse(messages);

        res.status(200).json({ status: 'success', data: plan });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.saveItinerary = async (req, res) => {
    try {
        const newItinerary = await Itinerary.create({
            ...req.body,
            user: req.user.id
        });
        res.status(201).json({ status: 'success', data: newItinerary });
    } catch (error) {
        res.status(400).json({ status: 'error', message: error.message });
    }
};

exports.getMyItineraries = async (req, res) => {
    try {
        const items = await Itinerary.find({ user: req.user.id }).sort('-createdAt');
        res.status(200).json({ status: 'success', data: items });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.deleteItinerary = async (req, res) => {
    await Itinerary.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    res.status(204).json({ status: 'success', data: null });
};