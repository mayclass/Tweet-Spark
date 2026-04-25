import { NextResponse } from "next/server";

function sanitizeLines(referenceText) {
  return referenceText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 20 && line.length < 280)
    .filter((line) => !/^https?:\/\//i.test(line));
}

function pickTopExamples(lines, topic) {
  const topicWords = new Set(
    topic
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3)
  );

  const scored = lines.map((line) => {
    const words = line.toLowerCase().split(/\W+/);
    let score = 0;
    for (const word of words) {
      if (topicWords.has(word)) score += 1;
    }
    if (line.includes("?")) score += 1;
    if (/\d/.test(line)) score += 1;
    return { line, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map((item) => item.line);
}

function fallbackGenerate(topic, examples) {
  const hook = examples.find((line) => line.includes("?")) || "Most people miss this.";
  const listStyle = examples.find((line) => /\d/.test(line)) || "3 practical ideas:";

  const variant1 = `${topic.trim()}\n\n${hook}\n\nHere is the shift: focus on one clear outcome, remove friction, and ship daily.`;
  const variant2 = `${topic.trim()}\n\n${listStyle}\n1) Learn from proven examples\n2) Rewrite with your angle\n3) Post, measure, and iterate`;

  return [variant1, variant2].map((tweet) => tweet.slice(0, 500));
}

async function openAiGenerate(topic, examples, count) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  const prompt = [
    "You are a high-quality social media writing assistant.",
    `Generate exactly ${count} tweet variants in plain text.`,
    "Rules:",
    "- Inspired by the reference style, but do not copy lines.",
    "- Keep each under 280 characters if possible.",
    "- No hashtags unless essential.",
    "- Return as a JSON array of strings and nothing else.",
    `Topic: ${topic}`,
    "Reference examples:",
    ...examples.map((example, idx) => `${idx + 1}. ${example}`),
  ].join("\n");

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: prompt,
      temperature: 0.8,
    }),
  });

  if (!response.ok) return null;

  const data = await response.json();
  const text = data?.output_text;
  if (!text) return null;

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => String(item).trim())
        .filter(Boolean)
        .slice(0, count);
    }
  } catch {
    return null;
  }

  return null;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const topic = String(body?.topic || "").trim();
    const referenceText = String(body?.referenceText || "").trim();
    const count = Math.min(2, Math.max(1, Number(body?.count || 2)));

    if (topic.length > 300) {
      return NextResponse.json({ error: "Topic is too long." }, { status: 400 });
    }

    if (referenceText.length > 100000) {
      return NextResponse.json({ error: "Reference file is too large. Keep it under 100000 characters." }, { status: 400 });
    }

    if (!topic || !referenceText) {
      return NextResponse.json({ error: "Topic and reference text are required." }, { status: 400 });
    }

    const lines = sanitizeLines(referenceText);
    if (lines.length < 3) {
      return NextResponse.json(
        { error: "Please provide at least 3 valid tweet-like lines in your TXT file." },
        { status: 400 }
      );
    }

    const examples = pickTopExamples(lines, topic);
    const aiVariants = await openAiGenerate(topic, examples, count);

    const usingAi = Array.isArray(aiVariants) && aiVariants.length >= 2;
    const variants = usingAi ? aiVariants : fallbackGenerate(topic, examples);

    return NextResponse.json({
      variants: variants
        .map((item) => String(item).trim())
        .filter(Boolean)
        .slice(0, 2),
      mode: usingAi ? "ai" : "free",
    });
  } catch {
    return NextResponse.json({ error: "Failed to generate tweets." }, { status: 500 });
  }
}
