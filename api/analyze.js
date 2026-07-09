// api/analyze.js — Vercel serverless function.
//
// Why this file exists: browser code is fully visible to every visitor, so an
// API key can never live in index.html. This function runs on Vercel's servers
// instead. It reads the key from an environment variable (set in the Vercel
// dashboard, never committed to git), forwards the request to Anthropic, and
// returns the response. The key is never sent to the browser.

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";

export default async function handler(req, res) {
  // Only POST is meaningful here.
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed — use POST." });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error: "Server is missing ANTHROPIC_API_KEY. In Vercel, add it under Settings → Environment Variables, then redeploy."
    });
    return;
  }

  // Model is configurable so you never edit code if the model string changes.
  // Set ANTHROPIC_MODEL in Vercel to override this default.
  const model = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const messages = body.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: "Request must include a non-empty 'messages' array." });
      return;
    }

    // Clamp the token budget: enough for a full report, capped to protect your allowance.
    const requested = parseInt(body.max_tokens, 10);
    const maxTokens = Math.min(Math.max(isNaN(requested) ? 2000 : requested, 256), 4000);

    const upstream = await fetch(ANTHROPIC_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({ model, max_tokens: maxTokens, messages })
    });

    const data = await upstream.json().catch(() => null);

    if (!upstream.ok) {
      // Surface Anthropic's own message so a wrong model / rate limit is obvious.
      const detail = data && data.error && data.error.message
        ? data.error.message
        : ("Anthropic returned HTTP " + upstream.status + ".");
      res.status(upstream.status).json({ error: detail });
      return;
    }

    // Pass the Anthropic response straight through; the browser parses data.content.
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: "Proxy error: " + (err && err.message ? err.message : "unknown") });
  }
}
