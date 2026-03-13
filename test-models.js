const { GoogleGenerativeAI } = require('@google/generative-ai');

async function test() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY_PROMPT_ENHANCER);

    const modelsToTest = ['gemini-1.5-flash', 'gemini-1.5-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash'];

    for (const modelName of modelsToTest) {
        try {
            console.log(`Testing model: ${modelName}`);
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent('Hi');
            console.log(`Success with: ${modelName} -> ${result.response.text().substring(0, 20)}...`);
        } catch (err) {
            console.error(`Error with ${modelName}:`, err.message);
        }
    }
}

test();
