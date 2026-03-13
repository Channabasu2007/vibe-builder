import { NextResponse } from "next/server";
import { getGeminiModel } from "@/lib/gemini-code-writer";
import { CODE_WRITER } from "@/prompts/code-writer";

export async function POST(request) {
  try {
    const { enhancedPrompt, skeleton } = await request.json();

    const model = getGeminiModel(CODE_WRITER, "gemini-2.5-flash");

    const USER_INSTRUCTION = `
      ### PROJECT BLUEPRINT (JSON)
      ${typeof enhancedPrompt === 'string' ? enhancedPrompt : JSON.stringify(enhancedPrompt)}

      ### ARCHITECTURE MANIFEST (XML)
      ${skeleton}

      TASK: 
      Implement all skeleton files sequentially. 
      Include stepId in <vibeaction> and use markers.
      CRITICAL: Ensure that all generated JSON files (like package.json) contain strictly valid JSON. Double-quote all strings, and check commas.
    `;

    // 2. Trigger your custom .stream() method (returns an AsyncGenerator)
    const result = await model.stream(USER_INSTRUCTION);

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          // The official SDK stream returns chunks that have a text() method
          for await (const chunk of result) {
            const chunkText = chunk.text();
            controller.enqueue(encoder.encode(chunkText));
          }
        } catch (err) {
          console.error("Streaming Error inside Code Writer:", err);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive"
      },
    });

  } catch (error) {
    console.error("Code Writer API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}