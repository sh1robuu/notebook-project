import assert from "node:assert/strict";
import {
  createHash,
  createSign,
  generateKeyPairSync,
  randomUUID,
} from "node:crypto";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import * as oidc from "openid-client";

export const fixtureClientId = "lessonboard-test-client";
export const fixtureClientSecret = "oidc-loopback-test-only";
type Fault =
  "signature" | "issuer" | "audience" | "expiry" | "nonce" | "cancelled";

export async function startOidcFixture(redirectUri: string) {
  const key = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const wrongKey = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const kid = "fixture-key";
  const codes = new Map<
    string,
    { nonce: string; challenge: string; subject: string; fault?: Fault }
  >();
  let selected: { subject: string; fault?: Fault } = { subject: randomUUID() };
  let exchanges = 0;
  let issuer: string;
  const server = createServer(async (request, response) => {
    function json(status: number, body: object) {
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(JSON.stringify(body));
    }
    const url = new URL(request.url!, issuer);
    try {
      switch (url.pathname) {
        case "/.well-known/openid-configuration":
          json(200, {
            issuer,
            authorization_endpoint: issuer + "/authorize",
            token_endpoint: issuer + "/token",
            jwks_uri: issuer + "/jwks",
            response_types_supported: ["code"],
            grant_types_supported: ["authorization_code"],
            subject_types_supported: ["public"],
            id_token_signing_alg_values_supported: ["RS256"],
            code_challenge_methods_supported: ["S256"],
            token_endpoint_auth_methods_supported: ["client_secret_post"],
          });
          break;
        case "/authorize": {
          const params = url.searchParams;
          assert.equal(params.get("client_id"), fixtureClientId);
          assert.equal(params.get("redirect_uri"), redirectUri);
          assert.equal(params.get("response_type"), "code");
          assert.equal(params.get("code_challenge_method"), "S256");
          assert.match(params.get("scope")!, /\bopenid\b/);
          const challenge = params.get("code_challenge")!;
          const nonce = params.get("nonce")!;
          const state = params.get("state")!;
          assert(challenge && nonce && state);
          const callback = new URL(redirectUri);
          callback.searchParams.set("state", state);
          if (selected.fault === "cancelled")
            callback.searchParams.set("error", "access_denied");
          else {
            const code = randomUUID();
            codes.set(code, { challenge, nonce, ...selected });
            callback.searchParams.set("code", code);
          }
          response.writeHead(302, { Location: callback.href });
          response.end();
          break;
        }
        case "/jwks":
          json(200, {
            keys: [
              {
                ...key.publicKey.export({ format: "jwk" }),
                kid,
                alg: "RS256",
                use: "sig",
              },
            ],
          });
          break;
        case "/token": {
          exchanges++;
          assert.equal(request.method, "POST");
          let body = "";
          for await (const chunk of request) body += String(chunk);
          const params = new URLSearchParams(body);
          assert.equal(params.get("client_id"), fixtureClientId);
          assert.equal(params.get("client_secret"), fixtureClientSecret);
          assert.equal(params.get("grant_type"), "authorization_code");
          assert.equal(params.get("redirect_uri"), redirectUri);
          const code = params.get("code")!;
          const authorization = codes.get(code);
          codes.delete(code);
          assert(authorization);
          assert.equal(
            createHash("sha256")
              .update(params.get("code_verifier")!)
              .digest("base64url"),
            authorization.challenge,
          );
          const { subject, nonce, fault } = authorization;
          const now = Math.floor(Date.now() / 1000);
          const header = { alg: "RS256", kid };
          const claims = {
            iss: fault === "issuer" ? issuer + "/wrong" : issuer,
            sub: subject,
            aud: fault === "audience" ? "wrong-client" : fixtureClientId,
            iat: fault === "expiry" ? now - 600 : now,
            exp: fault === "expiry" ? now - 300 : now + 600,
            nonce: fault === "nonce" ? "wrong-nonce" : nonce,
            email: subject + "@example.test",
            email_verified: true,
            name: "Giáo viên " + subject.slice(0, 8),
          };
          const signed = [header, claims]
            .map((part) =>
              Buffer.from(JSON.stringify(part)).toString("base64url"),
            )
            .join(".");
          const signature = createSign("RSA-SHA256")
            .update(signed)
            .sign(
              fault === "signature" ? wrongKey.privateKey : key.privateKey,
              "base64url",
            );
          json(200, {
            access_token: "loopback-access-token",
            token_type: "Bearer",
            expires_in: 600,
            id_token: signed + "." + signature,
          });
          break;
        }
        default:
          json(404, { error: "not_found" });
      }
    } catch {
      json(400, { error: "invalid_request" });
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  issuer = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
  let configuration: Promise<oidc.Configuration> | undefined;
  return {
    issuer,
    exchanges: () => exchanges,
    select(subject: string, fault?: Fault) {
      selected = { subject, fault };
    },
    configuration: () =>
      (configuration ??= oidc.discovery(
        new URL(issuer),
        fixtureClientId,
        fixtureClientSecret,
        oidc.ClientSecretPost(fixtureClientSecret),
        { execute: [oidc.allowInsecureRequests] },
      )),
    close: () =>
      new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  };
}
