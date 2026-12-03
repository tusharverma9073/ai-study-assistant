import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const mode = formData.get("mode") as string;
    const question = formData.get("question") as string;

    if (!file) {
      return NextResponse.json({ error: "Please upload a PDF file." }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const base64Data = Buffer.from(bytes).toString("base64");

    // 1. Interactive Quiz Mode (Returns JSON)
    if (mode === "quiz") {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          {
            inlineData: {
              mimeType: "application/pdf",
              data: base64Data,
            },
          },
          {
            text: `Generate 5 multiple-choice questions based on this PDF. Return ONLY a valid JSON array with this exact structure:
            [
              {
                "question": "Question text here",
                "options": ["Option A", "Option B", "Option C", "Option D"],
                "correctIndex": 0,
                "explanation": "Short explanation of why this answer is correct"
              }
            ]`,
          },
        ],
        config: {
          responseMimeType: "application/json",
        },
      });

      const quizData = JSON.parse(response.text || "[]");
      return NextResponse.json({ quiz: quizData });
    }

    // 2. Short Notes & Ask Question Modes (Returns Markdown)
    const prompt =
      mode === "notes"
        ? "Create concise, exam-ready short notes from this PDF. Use clear Markdown headings (##), bullet points, and bold text for key concepts and formulas."
        : `Answer the following question accurately based ONLY on the provided PDF using clean Markdown formatting:\n\nQuestion: ${question}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: base64Data,
          },
        },
        { text: prompt },
      ],
    });

    return NextResponse.json({ result: response.text });
  } catch (error) {
    console.error("Gemini API Error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Check your API key or PDF size." },
      { status: 500 }
    );
  }
}