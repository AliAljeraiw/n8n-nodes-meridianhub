// Runs against the built package: `npm run build && npm test`.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { verifyMeridianHubSignature } = require("../dist/nodes/MeridianHubTrigger/MeridianHubTrigger.node.js");

const secret = "whsec_fixture_" + "x".repeat(32);
const body = JSON.stringify({ id: "evt_1", type: "lead.created", data: { name: "Jordan Sample" } });
const sign = (t, payload = body, key = secret) => `t=${t},v1=${createHmac("sha256", key).update(`${t}.${payload}`).digest("hex")}`;
const now = 1_797_450_000;

test("accepts MeridianHub's signature within five minutes", () => {
  assert.equal(verifyMeridianHubSignature(secret, body, sign(now), now), true);
  assert.equal(verifyMeridianHubSignature(secret, body, sign(now - 299), now), true);
});

test("refuses missing, stale, altered or foreign signatures", () => {
  assert.equal(verifyMeridianHubSignature(secret, body, undefined, now), false);
  assert.equal(verifyMeridianHubSignature(secret, body, sign(now - 301), now), false);
  assert.equal(verifyMeridianHubSignature(secret, body + " ", sign(now), now), false);
  assert.equal(verifyMeridianHubSignature(secret, body, sign(now, body, "other-secret-" + "y".repeat(30)), now), false);
  assert.equal(verifyMeridianHubSignature(secret, body, `t=${now},v1=zz`, now), false);
  assert.equal(verifyMeridianHubSignature("", body, sign(now), now), false);
});
