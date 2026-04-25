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

export function generateLocalTweets({ topic, referenceText, count = 2 }) {
  const safeTopic = String(topic || "").trim();
  const safeReference = String(referenceText || "").trim();
  const safeCount = Math.min(2, Math.max(1, Number(count || 2)));

  if (!safeTopic || !safeReference) {
    throw new Error("Topic and reference text are required.");
  }

  if (safeTopic.length > 300) {
    throw new Error("Topic is too long.");
  }

  if (safeReference.length > 100000) {
    throw new Error("Reference file is too large. Keep it under 100000 characters.");
  }

  const lines = sanitizeLines(safeReference);
  if (lines.length < 3) {
    throw new Error("Please provide at least 3 valid tweet-like lines in your TXT file.");
  }

  const examples = pickTopExamples(lines, safeTopic);
  const variants = fallbackGenerate(safeTopic, examples)
    .map((item) => String(item).trim())
    .filter(Boolean)
    .slice(0, safeCount);

  return {
    variants,
    mode: "free",
  };
}
