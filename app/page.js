"use client";

import { useMemo, useState } from "react";

const BMAC_URL = "https://buymeacoffee.com/maybamaniya";

function readTextFromFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsText(file);
  });
}

export default function HomePage() {
  const [topic, setTopic] = useState("");
  const [referenceText, setReferenceText] = useState("");
  const [fileName, setFileName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [variants, setVariants] = useState([]);
  const [generationMode, setGenerationMode] = useState("free");
  const [copiedIndex, setCopiedIndex] = useState(-1);

  const canGenerate = useMemo(() => {
    return topic.trim().length > 2 && referenceText.trim().length > 20;
  }, [topic, referenceText]);

  async function handleFileChange(event) {
    setError("");
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".txt")) {
      setError("Please upload a .txt file.");
      return;
    }

    try {
      const text = await readTextFromFile(file);
      setReferenceText(text);
      setFileName(file.name);
    } catch {
      setError("Could not parse the file. Try a different TXT file.");
    }
  }

  async function generateTweets() {
    setError("");
    setIsLoading(true);
    setVariants([]);
    setCopiedIndex(-1);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, referenceText, count: 2 }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || "Generation failed.");
      }

      const payload = await response.json();
      setVariants(payload.variants || []);
      setGenerationMode(payload.mode === "ai" ? "ai" : "free");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setIsLoading(false);
    }
  }

  async function copyTweet(text) {
    try {
      await navigator.clipboard.writeText(text);
      const index = variants.findIndex((tweet) => tweet === text);
      setCopiedIndex(index);
    } catch {
      setError("Clipboard permission denied.");
    }
  }

  function useSampleData() {
    setFileName("sample-viral-tweets.txt");
    setTopic("Why writing one useful tweet daily compounds your personal brand");
    setReferenceText([
      "Most creators fail because they publish only when they feel inspired.",
      "What changed my growth: one focused post every day for 90 days.",
      "You do not need more ideas. You need a better publishing rhythm.",
      "3 things that improved my writing: clear hooks, short lines, strong endings.",
      "Ask better questions in your opening line and watch retention go up.",
      "Consistency beats intensity when you are building trust online.",
    ].join("\n"));
    setError("");
    setVariants([]);
    setCopiedIndex(-1);
  }

  function resetAll() {
    setTopic("");
    setReferenceText("");
    setFileName("");
    setError("");
    setVariants([]);
    setCopiedIndex(-1);
  }

  return (
    <main className="page-shell">
      <div className="noise" />

      <header className="topbar">
        <div className="brand-group">
          <p className="eyebrow">Writing Engine</p>
          <h1>Tweet Spark</h1>
          <p className="hero-copy">
            Turn your reference tweets into two clean, publish-ready draft variants for any topic.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="ghost-btn" onClick={useSampleData}>
            Use sample data
          </button>
          <a href={BMAC_URL} target="_blank" rel="noreferrer" className="tip-link">
            Support this project
          </a>
        </div>
      </header>

      <section className="panel input-panel">
        <div className="panel-head">
          <h2>Upload and generate</h2>
          <p>Upload TXT references, add a topic, and get exactly 2 variants.</p>
          <p>
            Mode: <strong>{generationMode === "ai" ? "AI Mode" : "Free Mode (No paid API required)"}</strong>
          </p>
        </div>

        <label className="field">
          <span>Reference TXT file</span>
          <input type="file" accept=".txt,text/plain" onChange={handleFileChange} />
          {fileName ? <small>Loaded: {fileName}</small> : null}
        </label>

        <label className="field">
          <span>Your topic</span>
          <textarea
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            rows={4}
            placeholder="Example: Why creators should build daily writing habits"
          />
        </label>

        <button type="button" onClick={generateTweets} disabled={!canGenerate || isLoading}>
          {isLoading ? "Generating 2 variants..." : "Generate 2 Variants"}
        </button>
        <button type="button" className="ghost-btn" onClick={resetAll} disabled={isLoading}>
          Reset
        </button>

        {error ? <p className="error">{error}</p> : null}
      </section>

      <section className="panel output-panel">
        <div className="panel-head">
          <h2>Generated drafts</h2>
          <p>Each output is inspired by your references and tuned to your topic.</p>
          {variants.length > 0 ? <p className="meta-note">Generated {variants.length} of 2 variants.</p> : null}
        </div>

        {variants.length === 0 ? (
          <p className="placeholder">No drafts yet. Upload your file and generate.</p>
        ) : (
          <div className="variants-grid">
            {variants.map((tweet, index) => (
              <article className="tweet-card" key={`${index}-${tweet.slice(0, 20)}`}>
                <p>{tweet}</p>
                <div className="card-footer">
                  <span>Variant {index + 1}</span>
                  <button type="button" onClick={() => copyTweet(tweet)}>
                    {copiedIndex === index ? "Copied" : "Copy"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer className="site-footer">
        <p>Built for simple, focused writing workflows. No login. No paid API required.</p>
      </footer>
    </main>
  );
}
