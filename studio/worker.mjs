import { accessConfigured, checkAccess } from "./access.mjs";
import { authorize } from "./session.mjs";
import engine from "./engine.cjs";
import { readBackup } from "./projects.mjs";

function json(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
function cloudProvider(env) {
  return {
    model: env.FOUNDRY_MODEL,
    async generate(messages, schema) {
      // Named slots enforce one distinct design per requested mechanism.
      const marks = schema.properties.designs.items.properties.mark.enum;
      const fixed = marks.length === 3;
      if (fixed) {
        const fields = schema.properties.designs.items.properties;
        delete fields.mark;
        const slots = Object.fromEntries(
          marks.map((m) => [
            m,
            {
              type: "object",
              properties: fields,
              required: Object.keys(fields),
              additionalProperties: false,
            },
          ]),
        );
        schema.properties.designs = {
          type: "object",
          properties: slots,
          required: marks,
          additionalProperties: false,
        };
      }
      const out = await env.AI.run(this.model, {
        messages,
        response_format: { type: "json_schema", json_schema: schema },
        max_tokens: 1400,
        temperature: 0.3,
      });
      if (!out.response) throw Error("No structured response");
      const result =
        typeof out.response === "string"
          ? JSON.parse(out.response)
          : out.response;
      if (fixed)
        result.designs = marks.map((mark) => ({
          ...result.designs[mark],
          mark,
        }));
      return result;
    },
  };
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const denied = accessConfigured(env)
      ? await checkAccess(request, env)
      : await authorize(request, env.ACCESS_KEY, url);
    if (denied) return denied;
    if (!path.startsWith("/api/")) {
      if (path === "/") url.pathname = "/index.html";
      const asset = await env.ASSETS.fetch(new Request(url, request));
      const response = new Response(asset.body, asset);
      response.headers.set("Cache-Control", "private, no-store");
      response.headers.set("X-Frame-Options", "DENY");
      return response;
    }
    if (path === "/api/config")
      return json({ provider: "Workers AI", model: env.FOUNDRY_MODEL });
    try {
      if (request.method === "GET") {
        if (path === "/api/projects") {
          const { results } = await env.DB.prepare(
            "SELECT id,name,saved,approved FROM snapshots ORDER BY saved DESC",
          ).all();
          return json(results);
        }
        if (/^\/api\/projects\/(?:local-)?[a-f0-9-]{36}$/.test(path)) {
          const row = await env.DB.prepare(
            "SELECT payload FROM snapshots WHERE id=?",
          )
            .bind(path.split("/").pop())
            .first();
          return row
            ? json(JSON.parse(row.payload))
            : json({ error: "Snapshot not found" }, 404);
        }
      }
      if (
        !["POST", "PUT"].includes(request.method) ||
        request.headers.get("content-type")?.split(";")[0] !==
          "application/json"
      )
        return json({ error: "Unsupported request" }, 400);
      const limit =
        path === "/api/projects" ||
        /^\/api\/projects\/(?:local-)?[a-f0-9-]{36}$/.test(path)
          ? 1800000
          : 12000;
      if (Number(request.headers.get("content-length")) > limit)
        return json(
          { error: "Snapshot too large. Export a local backup." },
          413,
        );
      const raw = await request.text();
      if (new TextEncoder().encode(raw).length > limit)
        return json(
          { error: "Request exceeds size limit. Export a local backup." },
          413,
        );
      if (path === "/api/projects" && request.method === "POST") {
        const { project } = readBackup(raw);
        const id = crypto.randomUUID();
        const approved =
          project.approved === true &&
          project.versions[project.chosen].status === "approved";
        await env.DB.prepare(
          "INSERT INTO snapshots(id,name,saved,approved,payload) VALUES(?,?,?,?,?)",
        )
          .bind(id, project.name, Date.now(), approved ? 1 : 0, raw)
          .run();
        return json({ id, approved }, 201);
      }
      const projectMatch = path.match(
        /^\/api\/projects\/(?:local-)?[a-f0-9-]{36}$/,
      );
      if (request.method === "PUT" && projectMatch) {
        const id = path.split("/").pop();
        const { project } = readBackup(raw);
        if (project.id !== id && project.projectId !== id)
          return json(
            { error: "Project identity does not match the save URL." },
            409,
          );
        const approved =
          project.approved === true &&
          project.versions[project.chosen].status === "approved";
        await env.DB.prepare(
          "INSERT INTO snapshots(id,name,saved,approved,payload) VALUES(?,?,?,?,?) " +
            "ON CONFLICT(id) DO UPDATE SET name=excluded.name,saved=excluded.saved,approved=excluded.approved,payload=excluded.payload",
        )
          .bind(id, project.name, Date.now(), approved ? 1 : 0, raw)
          .run();
        return json({ id, approved, saved: Date.now() });
      }
      if (request.method !== "POST")
        return json({ error: "Route not found" }, 404);
      const input = JSON.parse(raw);
      if (
        typeof input.name !== "string" ||
        !input.name.trim() ||
        input.name.length > 100
      )
        return json({ error: "Enter a component name." }, 400);
      if (path === "/api/research")
        return json(await engine.research(input.name));
      if (path === "/api/design")
        return json(await engine.design(input, cloudProvider(env)));
      return json({ error: "Route not found" }, 404);
    } catch (error) {
      if (path === "/api/design")
        return json(
          { error: "Generation failed. Please retry or choose manual sketch." },
          502,
        );
      return json(
        {
          error:
            path === "/api/research"
              ? "No live results. Try another topic."
              : "Could not process the snapshot.",
        },
        400,
      );
    }
  },
};
