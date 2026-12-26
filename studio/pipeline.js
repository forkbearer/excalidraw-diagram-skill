const { research, design } = require("./engine.cjs");
const provider = {
  model: process.env.FOUNDRY_MODEL || "qwen3:4b-instruct",
  async generate(messages, format) {
    const res = await fetch("http://127.0.0.1:11434/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        stream: false,
        format,
        options: { temperature: 0.55, num_ctx: 4096, num_predict: 1200 },
        messages,
      }),
      signal: AbortSignal.timeout(85000),
    });
    if (!res.ok)
      throw Error("Check that Ollama has " + this.model + " installed.");
    return JSON.parse((await res.json()).message.content);
  },
};
module.exports = async function pipeline(req, res) {
  res.setHeader("Content-Type", "application/json");
  const host = "127.0.0.1:" + (process.env.PORT || 49732);
  if (
    req.method !== "POST" ||
    req.headers.host !== host ||
    req.headers.origin !== "http://" + host ||
    req.headers["content-type"] !== "application/json"
  ) {
    res.writeHead(403);
    res.end("{}");
    return;
  }
  try {
    let raw = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 12000) throw Error("Shorten the brief.");
    }
    const input = JSON.parse(raw);
    if (
      typeof input.name !== "string" ||
      !input.name.trim() ||
      input.name.length > 100
    )
      throw Error("Enter a component name.");
    const result =
      req.url === "/api/research"
        ? await research(input.name)
        : await design(input, provider);
    res.end(JSON.stringify(result));
  } catch (e) {
    res.writeHead(502);
    res.end(JSON.stringify({ error: e.message }));
  }
};
