const User = require('../auth/userModel');
const aiService = require('./aiService');

exports.getChatResponse = async (req, res) => {
    try {
        const { message, coords, addressString, isEmergency } = req.body;
        const user = await User.findById(req.user.id);

        const systemPrompt = `
      You are WanderAI, a world-class travel assistant. 
      User Context:
      - Name: ${user.name}
      - Preferred Language: ${user.preferredLanguage}
      - GPS: ${addressString} (${coords?.lat}, ${coords?.lng})
      - Favorites: ${user.favoritePlaces.map(p => p.name).join(', ')}
      - Saved Attractions: ${user.savedAttractions.map(p => p.name).join(', ')}

      Guidelines:
      1. Provide travel assistance, translation, itineraries, or emergency guidance.
      2. If EMERGENCY: provide safety instructions and an 'emergencyCard' field.
      3. If TRANSLATION: provide it in a 'translation' field.
      4. If ITINERARY: use the GPS context to suggest real locations.
      
      Return strictly JSON:
      {
        "text": "Main response in markdown",
        "translation": "Optional translation string",
        "emergencyCard": { "local": "local text", "english": "english text" }
      }
    `.trim();

        const messages = [
            { role: "system", content: systemPrompt },
            { role: "user", content: message }
        ];

        const aiData = await aiService.generateChatResponse(messages);
        res.status(200).json({ status: 'success', data: aiData });
    } catch (error) {
        res.status(500).json({ status: 'error', message: error.message });
    }
};

exports.getRecommendations = async (req, res) => {
    try {
        const { location, coords, preferences } = req.body;
        const systemPrompt = `
            You are a local travel expert in ${location}. 
            Based on user favorites (${preferences.favorites.length}) and history, 
            provide 3 food suggestions, 3 attractions, 1 safety tip, and 1 custom/etiquette tip.
            Return strictly JSON matching the expected Dashboard structure.
        `;

        const messages = [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Suggest for current GPS: ${coords.lat}, ${coords.lng}` }
        ];

        const aiData = await aiService.generateChatResponse(messages);
        res.status(200).json({ status: 'success', data: aiData });
    } catch (error) {
        console.error("Recommendations Error:", error);
        res.status(500).json({ status: 'error', message: "Failed to generate recommendations" });
    }
};