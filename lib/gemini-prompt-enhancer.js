import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY_PROMPT_ENHANCER);

export const getGeminiModel = (systemInstruction, modelName = "gemini-1.5-flash") => {
  const model = genAI.getGenerativeModel({
    model: modelName,
    systemInstruction: systemInstruction
  });

  return {
    generate: async (userPrompt) => {
      const result = await model.generateContent(userPrompt);
      return result.response;
    },

    stream: async (userPrompt) => {
      const result = await model.generateContentStream(userPrompt);
      return result.stream;
    }
  };
};