import { NextResponse } from "next/server";
import { getGeminiModel } from "@/lib/gemini-prompt-enhancer";
import { USER_PROMPT_ENHANCER } from "@/prompts/user-prompt-enhancer";

export async function POST(request) {
  try {
    const { prompt } = await request.json();

    if (!prompt) {
      return NextResponse.json({ error: "No prompt provided by user." }, { status: 400 });
    }

    const model = getGeminiModel(USER_PROMPT_ENHANCER, "gemini-2.5-flash");
    const response = await model.generate(prompt);
    const text = response.text();

    const cleanedJson = text.replace(/```json|```/g, "").trim();
    const enrichedData = JSON.parse(cleanedJson);

    return NextResponse.json(enrichedData, { status: 200 });

  } catch (error) {
    console.error("Prompt Enrichment API Error:", error);
    return NextResponse.json(
      { error: "Failed to process request", details: error.message },
      { status: 500 }
    );
  }
}
