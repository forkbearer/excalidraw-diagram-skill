import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPair, SignJWT } from "jose";
import { checkAccess } from "./access.mjs";
import worker from "./worker.mjs";
const env = {
  ACCESS_TEAM: "sample",
  ACCESS_EMAIL: "owner@example.org",
  ACCESS_AUD: "studio",
  ACCESS_KEY: "old",
  ACCESS_SERVICE_CN: "skill",
};
const { privateKey, publicKey } = await generateKeyPair("RS256");
const origin = "https://studio.example.org";
async function check(claims = {}, path = "/", options = {}) {
  const jwt = await new SignJWT({
    iss: "https://sample.cloudflareaccess.com",
    aud: ["studio"],
    type: "app",
    email: env.ACCESS_EMAIL,
    ...claims,
  })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuedAt()
    .setExpirationTime(claims.exp ?? "5m")
    .sign(privateKey);
  return checkAccess(
    new Request(origin + path, {
      method: options.method,
      headers: { "Cf-Access-Jwt-Assertion": jwt, ...options.headers },
    }),
    env,
    publicKey,
  );
}
test("Access denies key-only, spoofed email and partial configuration", async () => {
  for (const config of [env, { ACCESS_AUD: "studio", ACCESS_KEY: "old" }]) {
    for (const path of ["/", "/history.json", "/api/projects", "/session"]) {
      const response = await worker.fetch(
        new Request(origin + path, {
          headers: {
            Authorization: "Bearer old",
            "Cf-Access-Authenticated-User-Email": env.ACCESS_EMAIL,
          },
        }),
        config,
      );
      assert.equal(response.status, 403);
    }
  }
});
test("Access checks the signed email, application, team and expiry", async () => {
  assert.equal(await check(), null);
  for (const bad of [
    { email: "other@example.org" },
    { type: "org" },
    { aud: "another-app" },
    { iss: "https://other.cloudflareaccess.com" },
    { exp: 1 },
  ]) {
    assert.equal((await check(bad)).status, 403);
  }
  const post = { method: "POST", headers: { Origin: origin } };
  assert.equal(await check({}, "/api/design", post), null);
  assert.equal(
    (await check({}, "/api/design", { method: "POST" })).status,
    403,
  );
  assert.equal(
    (await check({}, "/logout", post)).headers.get("Location"),
    "/cdn-cgi/access/logout",
  );
});
test("service identity needs the skill key and only reads project endpoints", async () => {
  const service = { email: undefined, common_name: "skill" };
  const auth = { headers: { Authorization: "Bearer old" } };
  assert.equal(await check(service, "/api/projects", auth), null);
  assert.equal((await check(service, "/api/projects")).status, 403);
  for (const path of ["/", "/history.json", "/api/design"])
    assert.equal((await check(service, path, auth)).status, 403);
});
