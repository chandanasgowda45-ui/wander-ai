const axios = require('axios');

/**
 * Generates a response from Gemini based on system context and user message
 */
exports.generateChatResponse = async (systemPrompt, userMessage) => {
    try {
        const response = await axios.post(
            'https://openrouter.ai/api/v1/chat/completions',
            {
                model: 'google/gemini-2.0-flash-001',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userMessage }
                ],
                response_format: { type: 'json_object' }
            },
            {
                headers: {
                    'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        const content = response.data.choices[0].message.content;
        return JSON.parse(content);
    } catch (error) {
        console.error('AI Fallback Service Error:', error.response?.data || error.message);
        return {
            text: "I'm having trouble connecting to my AI core right now. Please try again in a moment.",
            translation: null,
            emergencyCard: null
        };
    }
};