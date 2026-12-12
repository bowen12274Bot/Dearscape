import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { encodeMessage, validateEnvelope } from "../../src/features/mail/mime.js";
import { createDelivery, publicSite } from "../../src/features/mail/delivery.js";
import { GMAIL_SEND, googleAuthorization } from "../../src/features/mail/oauth.js";
import { submitGmail, DeliveryUnknown } from "../../src/features/mail/gmail.js";
import { settingsFrom, shareHash, readHash } from "../../works/lantern/settings.js";
import { renderEmail, plainEmail } from "../../mail-test/lantern-template.js";

const work = { id: 3, settingsFrom, shareHash, renderEmail, plainEmail };
const draft = { to: "朋友 <&>", from: "跨海的朋友".repeat(8), message: "平安 🏮\nHello & <world>!",
  warmth: 0.34, subject: "寄給你 💌 Hello".repeat(12), email: "test+card@example.org" };
const options = { siteUrl: "https://example.org/Dearscape/", captureStill: () => new Blob(["fixture"], { type: "image/png" }) };
const grant = { token: "test-only", expiresAt: Infinity };

test("single recipient, bounded subject, public deployment root", () => {
  validateEnvelope(draft.email, draft.subject);
  for (const email of ["a@example.org\r\nBcc: b@a.com", "x..y@a.com", "a@-a.com", "a@x.com,b@y.com", "a@x.com\n"])
    assert.throws(() => validateEnvelope(email, "hi"));
  for (const subject of ["", "\rBcc:", "a\nb", "x\u0000z", "a".repeat(257)]) assert.throws(() => validateEnvelope(draft.email, subject));
  for (const site of ["http://localhost/", "https://localhost/", "https://127.0.0.1/", "https://[::1]/",
    "https://192.168.0.1/", "https://a.localhost/", "https://user@example.org/", "https://example.org/?email=x", "https://example.org/path"])
    assert.throws(() => publicSite(site));
});

test("stdlib MIME parser decodes UTF-8 and a large inline image byte-for-byte", async () => {
  const settings = settingsFrom(draft);
  const url = new URL(shareHash(settings), options.siteUrl).href;
  const cid = crypto.randomUUID() + "@dearscape.invalid";
  const html = renderEmail(settings, { image: "cid:" + cid, url });
  const plain = plainEmail(settings, url);
  assert.ok(html.includes("&lt;world&gt;"));
  assert.deepEqual(readHash(new URL(url).hash), settings);
  const bytes = Buffer.alloc(3 * 1024 * 1024 + 11, 0xaa);
  const image = new Blob([bytes], { type: "image/png" });
  const raw = await encodeMessage({ ...draft, html, plain, cid, image });
  assert.match(raw, /^[\w-]+$/);
  const mime = Buffer.from(raw, "base64url");
  assert.doesNotMatch(mime.toString("ascii"), /(?<!\r)\n|\r(?!\n)/);
  const parsed = spawnSync(process.env.PYTHON || "python", [fileURLToPath(new URL("./parse.py", import.meta.url))],
    { input: mime, encoding: "utf8", env: { ...process.env, PYTHONIOENCODING: "utf-8" } });
  assert.equal(parsed.status, 0, parsed.error?.message || parsed.stderr);
  assert.deepEqual(JSON.parse(parsed.stdout), { subject: draft.subject, to: draft.email, plain: plain.replaceAll("\n", "\r\n"),
    html, cid: "<" + cid + ">", png: createHash("sha256").update(bytes).digest("hex") });
});

test("GIS requests only send, opens from click, checks scope and handles popup/consent errors", async () => {
  let config, outcome, clicks = 0, scope = true;
  const api = { initTokenClient(c) {
    config = c;
    return { requestAccessToken() { clicks++; outcome(c); } };
  }, hasGrantedAllScopes(_response, requested) { return scope && requested === GMAIL_SEND; } };
  const authorize = googleAuthorization(api, "fixture.apps.googleusercontent.com");
  assert.equal(clicks, 0);
  outcome = c => c.callback({ access_token: "test-only", expires_in: 3600 });
  assert.equal((await authorize()).token, "test-only");
  assert.equal(config.scope, GMAIL_SEND);
  assert.equal(config.include_granted_scopes, false);
  scope = false;
  await assert.rejects(authorize, /寄送權限/);
  scope = true;
  outcome = c => c.callback({ access_token: "test-only", expires_in: 0 });
  await assert.rejects(authorize, /過期/);
  outcome = c => c.callback({ error: "access_denied" });
  await assert.rejects(authorize, { name: "AbortError" });
  outcome = c => c.error_callback({ type: "popup_closed" });
  await assert.rejects(authorize, { name: "AbortError" });
  outcome = c => c.error_callback({ type: "popup_failed_to_open" });
  await assert.rejects(authorize, /允許/);
});

test("snapshot, double confirmation, late callbacks and ambiguous delivery", async () => {
  let calls = 0, posted;
  const flow = createDelivery({ submit(raw) { calls++; posted = raw; } });
  const mutable = { ...draft };
  const mail = await flow.prepare(work, mutable, options);
  const auth = Promise.withResolvers();
  const first = flow.confirm(() => auth.promise);
  mutable.email = "changed@example.org";
  await flow.confirm(() => assert.fail("duplicate authorization"));
  auth.resolve(grant);
  await first;
  assert.equal(calls, 1);
  assert.match(Buffer.from(posted, "base64url").toString("ascii"), /\r\nTo: test\+card@example.org\r\n/);
  assert.equal(mail.email, draft.email);
  assert.equal(flow.state, "sent");
  await flow.confirm(() => assert.fail("sent twice"));
  flow.reset();
  await flow.prepare(work, draft, options);
  const late = Promise.withResolvers();
  const cancelled = flow.confirm(() => late.promise);
  flow.reset();
  late.resolve(grant);
  await cancelled;
  assert.equal(calls, 1);
  const local = await flow.prepare(work, draft, { ...options, siteUrl: "", localPreviewBase: "http://localhost:5178/" });
  assert.equal(flow.state, "preview");
  assert.ok(local.url.startsWith("http://localhost:5178/#view/3?"));
  await flow.confirm(() => assert.fail("local preview must never authorize"));
  const network = Promise.withResolvers();
  const interrupted = createDelivery({ submit: () => network.promise });
  await interrupted.prepare(work, draft, options);
  const sending = interrupted.confirm(() => grant);
  await Promise.resolve();
  assert.equal(interrupted.reset(), false);
  network.reject(new DeliveryUnknown());
  await sending;
  assert.equal(interrupted.state, "unknown");
  await interrupted.confirm(() => assert.fail("ambiguous result must not retry"));
});

test("Gmail posts raw only once and classifies responses without echoing provider data", async () => {
  let requests = 0;
  await submitGmail("raw", grant, async (url, init) => {
    requests++;
    assert.equal(url, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    assert.equal(init.method, "POST");
    assert.equal(init.headers.Authorization, "Bearer test-only");
    assert.deepEqual(JSON.parse(init.body), { raw: "raw" });
    return Response.json({ id: "mock-id" });
  });
  assert.equal(requests, 1);
  await assert.rejects(() => submitGmail("", { ...grant, expiresAt: 1 }, () => assert.fail()), /過期/);
  for (const [status, reason, pattern] of [[400, "", /收件地址/], [401, "", /失效/], [403, "", /權限/],
    [403, "userRateLimitExceeded", /配額/], [429, "", /配額/], [503, "", /不明/], [408, "", /不明/], [200, "", /不明/]]) {
    await assert.rejects(() => submitGmail("", grant, () => Response.json({ error: { errors: [{ reason }] } }, { status })), pattern);
  }
  await assert.rejects(() => submitGmail("", grant, () => { throw TypeError(); }), DeliveryUnknown);
});
