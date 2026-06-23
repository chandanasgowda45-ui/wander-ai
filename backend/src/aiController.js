const User = require('./modules/auth/userModel');
const aiService = require('./aiService');

exports.getChatResponse = async (req, res, next) => {
    try {
        const { message, coords, addressString, isEmergency, emergencyType } = req.body;

        // Graceful handling of user context if login/auth is broken
        let userName = "Traveler";
        let preferredLanguage = "en";
        let favorites = "None";

        if (req.user && req.user.id) {
            try {
                const user = await User.findById(req.user.id);
                if (user) {
                    userName = user.name || userName;
                    preferredLanguage = user.preferredLanguage || preferredLanguage;
                    favorites = user.favoritePlaces?.map(p => p.name).join(', ') || "None";
                }
            } catch (err) {
                console.warn("Personalization context skipped: Auth/DB issue");
            }
        }

        const systemPrompt = `
      You are WanderAI, a world-class travel assistant.
      
      Supported Languages: English, Kannada, Hindi, Tamil, Telugu, Malayalam. 
      (Do NOT use or offer Japanese, French, or Spanish).

      User Context:
      - Name: ${userName}
      - Preferred Language: ${preferredLanguage}
      - Current Location: ${addressString || 'Unknown'}
      - GPS Coords: ${coords ? `${coords.lat}, ${coords.lng}` : 'Unknown'}
      - Favorites: ${favorites}

      Guidelines:
      1. Provide travel assistance, local insights, or translation.
      2. If isEmergency is true (Type: ${emergencyType || 'General'}), prioritize safety instructions.
      3. Suggest real nearby locations or explain local customs based on context.
      
      Return strictly valid JSON with this structure:
      {
        "text": "Main response in markdown format",
        "translation": "Optional translation if requested, otherwise null",
        "emergencyCard": { "local": "Local language text", "english": "English translation" } or null
      }
    `.trim();

        const aiResponse = await aiService.generateChatResponse(systemPrompt, message);

        return res.status(200).json({
            status: "success",
            data: {
                text: aiResponse.text || "I encountered an issue processing that request.",
                translation: aiResponse.translation || null,
                emergencyCard: aiResponse.emergencyCard || null
            }
        });

    } catch (error) {
        console.error("Gemini Controller Error:", error);
        return res.status(500).json({
            status: "error",
            message: "Internal AI processing error"
        });
    }
};