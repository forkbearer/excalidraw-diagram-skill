import { createRemoteJWKSet, jwtVerify } from "jose";
import { privateResponse } from "./session.mjs";

let cached;
function keys(issuer) {
  if (cached?.issuer !== issuer)
    cached = {
      issuer,
      resolve: createRemoteJWKSet(new URL(issuer + "/cdn-cgi/access/certs")),
    };
  return cached.resolve;
}

// Stage the migration without allowing fallback on incomplete configuration.
export function accessConfigured(env) {
  return ["ACCESS_TEAM", "ACCESS_AUD", "ACCESS_EMAIL"].some(
    (k) => env[k] !== undefined,
  );
}

export async function checkAccess(request, env, resolve) {
  const { ACCESS_TEAM: team, ACCESS_AUD: audience, ACCESS_EMAIL: email } = env;
  const deny = () =>
    privateResponse('{"error":"Cloudflare Access sign-in required"}', 403, {
      "Content-Type": "application/json",
    });
  if (!team || !/^[a-z0-9-]+$/.test(team) || !audience || !email) return deny();
  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return deny();
  const assertion = request.headers.get("Cf-Access-Jwt-Assertion");
  if (!assertion) return deny();
  const issuer = "https://" + team + ".cloudflareaccess.com";
  try {
    const { payload } = await jwtVerify(assertion, resolve ?? keys(issuer), {
      issuer,
      audience,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "iat"],
    });
    if (payload.type !== "app") return deny();
    if (!payload.email) {
      // Optional service identity is restricted to the read-only skill.
      if (
        !env.ACCESS_SERVICE_CN ||
        payload.common_name !== env.ACCESS_SERVICE_CN ||
        request.method !== "GET" ||
        !/^\/api\/projects(\/[a-f0-9-]{36})?$/.test(url.pathname) ||
        !env.ACCESS_KEY ||
        request.headers.get("Authorization") !== "Bearer " + env.ACCESS_KEY
      )
        return deny();
      return null;
    }
    if (payload.email.toLowerCase() !== email.trim().toLowerCase())
      return deny();
  } catch {
    return deny();
  }
  if (
    request.method !== "GET" &&
    request.method !== "HEAD" &&
    origin !== url.origin
  )
    return deny();
  if (url.pathname === "/session") return deny();
  if (url.pathname === "/logout")
    return privateResponse(null, 303, { Location: "/cdn-cgi/access/logout" });
  return null;
}
