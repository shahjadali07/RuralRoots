const ai = require("../config/gemini");

const testGemini = async (req, res) => {
    try {
        const response = await ai.models.generateContent({
            model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
            contents: "Suggest three rural tourism experiences in Varanasi."
        });

        res.status(200).json({
            success: true,
            message: "Gemini API connected successfully",
            result: response.text
        });

    } catch (error) {
        console.error("Gemini Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Gemini API connection failed"
        });
    }
};

module.exports = { testGemini };