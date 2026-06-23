const aiService = require('./aiService');

exports.chat = async (req, res) => {
    try {

        const { message } = req.body;

        const response = await aiService.askAI(message)

        res.status(200).json({
            status: "success",
            data: {
                text: response,
                translation: null,
                emergencyCard: null
            }
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: "error",
            message: "AI request failed"
        });
    }
};