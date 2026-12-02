import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const scope = "https://example.org/savings-calculator/";
const worker = readFileSync(new URL("../freshness-worker.js", import.meta.url), "utf8");

function handleRequest(request, fetch) {
  const handlers = new Map();
  const self = { registration: { scope }, addEventListener: (name, fn) => handlers.set(name, fn) };
  runInNewContext(worker, { self, fetch, Headers, Response });
  let response;
  handlers.get("fetch")({ request, respondWith: value => { response = value; } });
  return response;
}

test("each site request revalidates upstream and prevents stale renderer-cache hits", async () => {
  for (const file of ["", "styles.css", "app.mjs", "calculator.mjs", "i18n.mjs"]) {
    const request = new Request(scope + file);
    const response = await handleRequest(request, (forwarded, options) => {
      assert.equal(forwarded, request);
      assert.equal(options.cache, "no-cache");
      return new Response("current contents", { headers: {
        "Cache-Control": "max-age=600", "Content-Type": "text/plain", "Content-Encoding": "gzip",
      } });
    });
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(response.headers.get("Content-Type"), "text/plain");
    assert.equal(response.headers.has("Content-Encoding"), false);
    assert.equal(await response.text(), "current contents");
  }
});

test("the calculator worker only handles GET requests in its project directory", () => {
  for (const request of [
    new Request("https://example.org/savings-calculator-other/app.mjs"),
    new Request("https://other.example/savings-calculator/app.mjs"),
    new Request(scope, { method: "POST" }),
  ]) {
    assert.equal(handleRequest(request, () => assert.fail("unexpected fetch")), undefined);
  }
});
