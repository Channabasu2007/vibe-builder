import { NextResponse } from "next/server";
import { getGeminiModel } from "@/lib/gemini-skeleton-maker";
import { SKELETON_MAKER } from "@/prompts/skeleton-maker";
import { FULLSTACK_FOUNDATION } from "@/prompts/templates/fullstack";
import { NODE_EXPRESS_FOUNDATION } from "@/prompts/templates/node-express";
import { NEXTJS_FOUNDATION } from "@/prompts/templates/nextjs";
import { REACT_FOUNDATION } from "@/prompts/templates/reactjs";
import { HTML_CSS_JS_FOUNDATION } from "@/prompts/templates/html-css-js";

export async function POST(request) {
  try {
    const { enhancedPrompt, foundation } = await request.json();
    let foundationTemplate = '';
    if (foundation === 'fullstack') {
      foundationTemplate = FULLSTACK_FOUNDATION;
    } else if (foundation === 'node-express') {
      foundationTemplate = NODE_EXPRESS_FOUNDATION;
    } else if (foundation === 'nextjs') {
      foundationTemplate = NEXTJS_FOUNDATION;
    } else if (foundation === 'react') {
      foundationTemplate = REACT_FOUNDATION;
    } else if (foundation === 'html-css-js') {
      foundationTemplate = HTML_CSS_JS_FOUNDATION;
    }

    const model = getGeminiModel(SKELETON_MAKER, "gemini-2.5-flash");

    const result = await model.stream(foundationTemplate);

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of result) {
            const chunkText = chunk.text();
            controller.enqueue(encoder.encode(chunkText));
          }
        } catch (streamError) {
          console.error("Streaming Error:", streamError);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Architect API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
