import express from "express";
import OpenAI from "openai";

const app = express();
const port = process.env.PORT || 3000;
const apiKey = process.env.OPENAI_API_KEY;
const client = apiKey ? new OpenAI({ apiKey }) : null;

if (!apiKey) {
  console.warn("OPENAI_API_KEY is not set. UI will load, but API calls will return an error until the key is configured.");
}

app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => {
  res.type("html").send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Minimal OpenAI Web App</title>
    <style>
      :root {
        --bg: #0f172a;
        --card: #111827;
        --text: #e5e7eb;
        --muted: #9ca3af;
        --accent: #22c55e;
        --accent-2: #16a34a;
        --border: #374151;
      }

      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial;
        color: var(--text);
        background: radial-gradient(circle at 20% 0%, #1e293b, var(--bg));
        display: grid;
        place-items: center;
        padding: 24px;
      }

      .app {
        width: min(760px, 100%);
        background: color-mix(in srgb, var(--card) 90%, black);
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(0, 0, 0, 0.35);
      }

      h1 {
        margin: 0 0 14px;
        font-size: 1.25rem;
      }

      form {
        display: grid;
        gap: 10px;
      }

      input {
        width: 100%;
        padding: 12px 14px;
        border-radius: 10px;
        border: 1px solid var(--border);
        background: #0b1220;
        color: var(--text);
        font-size: 15px;
      }

      button {
        width: fit-content;
        padding: 10px 14px;
        border: 0;
        border-radius: 10px;
        color: #052e16;
        background: var(--accent);
        font-weight: 700;
        cursor: pointer;
      }

      button:hover { background: var(--accent-2); }
      button:disabled { opacity: 0.7; cursor: wait; }

      .output {
        margin-top: 14px;
        min-height: 120px;
        border: 1px solid var(--border);
        border-radius: 10px;
        background: #020617;
        padding: 12px;
        white-space: pre-wrap;
        line-height: 1.45;
      }

      .muted { color: var(--muted); }
    </style>
  </head>
  <body>
    <main class="app">
      <h1>Minimal OpenAI Web App</h1>
      <form id="chatForm">
        <input id="prompt" type="text" placeholder="Ask something..." required />
        <button id="submitBtn" type="submit">Submit</button>
      </form>
      <section id="output" class="output muted">Output will appear here.</section>
    </main>

    <script>
      const form = document.getElementById("chatForm");
      const promptInput = document.getElementById("prompt");
      const output = document.getElementById("output");
      const submitBtn = document.getElementById("submitBtn");

      // Ignore a known non-app error frequently injected by browser extensions.
      window.addEventListener("error", (event) => {
        const message = String(event?.message || "");
        if (message.includes("mgt.clearMarks is not a function")) {
          event.preventDefault();
          console.warn("Ignored external script error:", message);
        }
      });

      window.addEventListener("unhandledrejection", (event) => {
        const reasonText = String(event?.reason?.message || event?.reason || "");
        if (reasonText.includes("mgt.clearMarks is not a function")) {
          event.preventDefault();
          console.warn("Ignored external promise rejection:", reasonText);
        }
      });

      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const prompt = promptInput.value.trim();
        if (!prompt) return;

        submitBtn.disabled = true;
        output.classList.remove("muted");
        output.textContent = "Loading...";

        try {
          const res = await fetch("/api/ask", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ prompt })
          });

          const data = await res.json();
          if (!res.ok) {
            const detail = data.error ? data.error : "Request failed";
            const status = data.status ? " (status " + data.status + ")" : "";
            throw new Error(detail + status);
          }

          output.textContent = data.output || "(No response)";
        } catch (err) {
          output.textContent = "Error: " + (err.message || "Unknown error");
        } finally {
          submitBtn.disabled = false;
        }
      });
    </script>
  </body>
</html>`);
});

app.post("/api/ask", async (req, res) => {
  const prompt = String(req.body?.prompt || "").trim();
  if (!prompt) {
    return res.status(400).json({ error: "Prompt is required." });
  }

  if (!client) {
    return res.status(500).json({
      error: "Server is missing OPENAI_API_KEY. Set it in your terminal, then restart the app.",
      status: 500
    });
  }

  try {
    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: prompt
    });

    const output = response.output_text || "";
    return res.json({ output });
  } catch (error) {
    console.error("OpenAI error:", error);
    const status = Number.isInteger(error?.status) ? error.status : 500;
    const apiMessage = error?.error?.message || error?.message || "Failed to call OpenAI API.";
    let hint = "";

    if (status === 401) {
      hint = "Check OPENAI_API_KEY.";
    } else if (status === 429) {
      hint = "Rate limit reached. Try again shortly.";
    } else if (status >= 500) {
      hint = "OpenAI service may be temporarily unavailable.";
    }

    const composed = hint ? `${apiMessage} ${hint}` : apiMessage;
    return res.status(status).json({ error: composed, status });
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
