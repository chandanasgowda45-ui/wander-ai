const axios = require('axios');

exports.askAI = async (message) => {
    try {

        const response = await axios.post(
            'https://openrouter.ai/api/v1/chat/completions',
            {
                model: 'openrouter/auto',
                messages: [
                    {
                        role: 'user',
                        content: message
                    }
                ]
            },
            {
                headers: {
                    Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        console.log("OPENROUTER RESPONSE:", response.data);

        return response.data.choices[0].message.content;

    } catch (error) {

        console.log("========== FULL ERROR ==========");
        console.log(error.response?.data);
        console.log(error.response?.status);
        console.log(error.message);
        console.log("================================");

        return "AI service temporarily unavailable.";
    }
};
