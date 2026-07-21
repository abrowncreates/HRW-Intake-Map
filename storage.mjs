import { getStore } from "@netlify/blobs";

// Single shared store for the whole intake team — there's no per-user login
// in this app, so every key here is visible to everyone who uses the tool,
// same as the "shared" data in the original artifact version.
const STORE_NAME = "homeroots-intake";

export default async (req) => {
  const url = new URL(req.url);
  const key = url.searchParams.get("key");

  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: cors });
  }

  if (!key || key.length > 200 || /[\s\/\\'"]/.test(key)) {
    return new Response(JSON.stringify({ error: "Invalid or missing 'key' parameter." }), {
      status: 400,
      headers: { "Content-Type": "application/json", ...cors },
    });
  }

  const store = getStore(STORE_NAME);

  try {
    if (req.method === "GET") {
      const value = await store.get(key, { type: "text" });
      return new Response(JSON.stringify({ key, value }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...cors },
      });
    }

    if (req.method === "PUT" || req.method === "POST") {
      const body = await req.text();
      if (body.length > 5_000_000) {
        return new Response(JSON.stringify({ error: "Value too large (5MB limit)." }), {
          status: 413,
          headers: { "Content-Type": "application/json", ...cors },
        });
      }
      await store.set(key, body);
      return new Response(JSON.stringify({ key, value: body }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...cors },
      });
    }

    if (req.method === "DELETE") {
      await store.delete(key);
      return new Response(JSON.stringify({ key, deleted: true }), {
        status: 200,
        headers: { "Content-Type": "application/json", ...cors },
      });
    }

    return new Response("Method not allowed", { status: 405, headers: cors });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || "Storage error" }), {
      status: 500,
      headers: { "Content-Type": "application/json", ...cors },
    });
  }
};

export const config = { path: "/api/storage" };
