const cookie = "__Host-foundry";
const lifetime = 8 * 3600;
const encoder = new TextEncoder();
const login = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Private studio · Icon Foundry</title>
<style>body{font:16px system-ui;color:#193849;background:#f5f8f7;margin:12vh auto;padding:24px;max-width:380px}
form{background:white;padding:28px;border:1px solid #dae2de;border-radius:18px}
input,button{font:inherit;width:100%;box-sizing:border-box;padding:12px;margin:10px 0;border:1px solid #bdccc9;border-radius:8px}
button{background:#155d54;color:white;cursor:pointer}a{color:#155d54}h1{font-size:26px}</style>
<form action="/session" method="post">Icon Foundry<h1>Private design studio</h1>
<label>Workspace access key<input name="key" type="password" autocomplete="current-password" required></label>
<button>Sign in</button></form><p><a href="https://forkbearer-icon-library.samareddyofficial.workers.dev/">Browse the public icon library →</a></p></html>`;

export function privateResponse(body, status = 200, headers = {}) {
  return new Response(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}
async function signature(secret, expiry) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const bytes = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode("foundry-session:" + expiry),
  );
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
export async function authorize(request, secret, url) {
  const path = url.pathname;
  const now = Math.floor(Date.now() / 1000);
  const api = path.startsWith("/api/");
  const origin = request.headers.get("Origin");
  if (
    (origin && origin !== url.origin) ||
    (request.method === "POST" && !api && origin !== url.origin)
  )
    return privateResponse('{"error":"Unexpected origin"}', 403);
  if (request.method === "POST" && ["/session", "/logout"].includes(path)) {
    const logout = path === "/logout";
    let value = "";
    if (!logout) {
      if (
        !secret ||
        !request.headers
          .get("Content-Type")
          ?.startsWith("application/x-www-form-urlencoded") ||
        new URLSearchParams(await request.text()).get("key") !== secret
      )
        return privateResponse("Invalid workspace key. Go back to retry.", 401);
      const expiry = now + lifetime;
      value = expiry + "." + (await signature(secret, expiry));
    }
    return privateResponse(null, 303, {
      Location: "/",
      "Set-Cookie":
        cookie +
        "=" +
        value +
        "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" +
        (logout ? 0 : lifetime),
    });
  }
  const bearer = request.headers.get("Authorization");
  if (secret && api && bearer === "Bearer " + secret) return null;
  const token = (request.headers.get("Cookie") || "")
    .split(/; */)
    .find((c) => c.startsWith(cookie + "="))
    ?.slice(cookie.length + 1);
  if (secret && token && !bearer) {
    const expiry = token.split(".")[0];
    if (
      Number(expiry) > now &&
      token === expiry + "." + (await signature(secret, expiry))
    )
      return null;
  }
  if (!api && (path === "/" || path === "/index.html"))
    return privateResponse(login, 200, {
      "Content-Type": "text/html;charset=UTF-8",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",
    });
  return privateResponse('{"error":"Sign in to the private studio."}', 401, {
    "Content-Type": "application/json",
  });
}
