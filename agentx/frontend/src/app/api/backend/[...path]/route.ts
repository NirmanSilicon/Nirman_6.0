export const dynamic = "force-dynamic";
export const maxDuration = 180;

async function handle(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (path[0] !== "playground" || path[1] !== "api" || !path.every(segment => /^[a-zA-Z0-9_-]+$/.test(segment))) {
    return Response.json({ detail: "Unknown playground endpoint." }, { status: 404 });
  }
  const limit = 10 * 1024 * 1024 + 128 * 1024;
  if (Number(request.headers.get("content-length") || 0) > limit) {
    return Response.json({ detail: "Files must be 10 MB or smaller." }, { status: 413 });
  }
  try {
    const body = request.method === "GET" ? undefined : await request.arrayBuffer();
    if (body && body.byteLength > limit) return Response.json({ detail: "Files must be 10 MB or smaller." }, { status: 413 });
    const headers = new Headers();
    const contentType = request.headers.get("content-type");
    if (contentType) headers.set("content-type", contentType);
    const target = new URL("/" + path.join("/"), process.env.AGENT_X_BACKEND_URL || "http://127.0.0.1:18083");
    target.search = new URL(request.url).search;
    const response = await fetch(target, {
      method: request.method, headers, body, cache: "no-store", redirect: "manual",
      signal: AbortSignal.timeout(175_000),
    });
    const forwarded = new Headers({ "Cache-Control": "no-store" });
    for (const name of ["content-type", "content-disposition"]) {
      const value = response.headers.get(name);
      if (value) forwarded.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers: forwarded });
  } catch {
    return Response.json({ detail: "The playground backend is unavailable. Start agentx/run_local.py on port 18083, then retry." }, { status: 503 });
  }
}
export { handle as GET, handle as POST };
