import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY_PROMPT_ENHANCER);

export const getGeminiModel = (systemInstruction, modelName = "gemini-1.5-flash") => {
  const model = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction: systemInstruction
  });

  return {
    // 1. Standard Generation (Great for the JSON-only Stage 1)
    generate: async (userPrompt) => {
      // The official SDK uses a different response structure
      const result = await model.generateContent(userPrompt);
      return result.response;
    },

    // 2. Streaming Generation (Essential for Stage 2 & 3)
    stream: async (userPrompt) => {
      const result = await model.generateContentStream(userPrompt);
      return result.stream;
    }
  };
};