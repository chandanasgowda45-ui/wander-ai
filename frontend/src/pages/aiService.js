const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

exports.generateChatResponse = async (messages) => {
    try {
        // Map OpenAI-style messages to Gemini prompt string
        const systemInstruction = messages.find(m => m.role === 'system')?.content || "";
        const userMessage = messages.find(m => m.role === 'user')?.content || "";

        const model = genAI.getGenerativeModel({
            model: "gemini-1.5-flash",
            systemInstruction: systemInstruction, // Use native system instruction field
            generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.7
            }
        });

        const result = await model.generateContent(userMessage);
        const response = await result.response;
        const text = response.text();

        return JSON.parse(text);
    } catch (error) {
        console.error("Gemini Service Error:", error.message);
        if (error.message.includes('404')) {
            throw new Error("Model not found. Please check API Key and Service enablement.");
        }
        throw new Error("AI service is temporarily unavailable.");
    }
};