import { NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

type Product = {
  id: number;
  name: string;
  views: number;
};

type AiItem = {
  id: number;
  viralityScore: number;
  difficulty: number;
  predictedLifetime: "Short" | "Medium" | "Long" | string;
  recommendedHook: string;
};

export async function POST(req: Request) {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "Missing OPENAI_API_KEY" },
        { status: 500 }
      );
    }

    const body = await req.json();
    const products: Product[] = body.products || [];

    if (!products.length) {
      return NextResponse.json(
        { status: "ok", items: [] as AiItem[] },
        { status: 200 }
      );
    }

    const summaries = products.map((p, index) => ({
      id: index,
      name: p.name,
      views: p.views,
    }));

    const systemPrompt = `
You are an expert product virality analyst.
Return ONLY VALID JSON for each product.

For each product, return:
- viralityScore (0–100)
- difficulty (1–3)
- predictedLifetime ("Short", "Medium", "Long")
- recommendedHook (short viral hook)
    `.trim();

    const userPrompt = `
Analyze these products and respond ONLY with JSON:

${JSON.stringify(summaries, null, 2)}
    `.trim();

    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const raw = completion.choices[0].message.content ?? "{}";

    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      console.error("Failed to parse AI JSON:", raw);
      return NextResponse.json(
        { error: "AI returned invalid JSON", raw },
        { status: 500 }
      );
    }

    const itemsFromAi: AiItem[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.items)
      ? parsed.items
      : [];

    const scored: AiItem[] = products.map((p, index) => {
      const aiItem = itemsFromAi[index] || {};

      return {
        id: p.id ?? index,
        viralityScore: aiItem.viralityScore ?? 75,
        difficulty: aiItem.difficulty ?? 2,
        predictedLifetime: aiItem.predictedLifetime ?? "Medium",
        recommendedHook:
          aiItem.recommendedHook ??
          `Why ${p.name} is blowing up right now...`,
      };
    });

    return NextResponse.json({
      status: "ok",
      items: scored,
    });
  } catch (err: any) {
    console.error("AI scoring error:", err);
    return NextResponse.json(
      { error: "AI scoring failed", details: String(err) },
      { status: 500 }
    );
  }
}