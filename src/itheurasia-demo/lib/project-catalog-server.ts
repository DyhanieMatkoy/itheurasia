import "server-only";

export async function projectCatalog(path: string, method = "GET", actor?: string, body?: unknown) {
  const base = process.env.ITHEURASIA_PROJECT_CATALOG_URL || "http://127.0.0.1:3430";
  const headers = new Headers();
  if (actor) headers.set("X-Catalog-Actor", actor);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  const response = await fetch(new URL(path, base), {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store", signal: AbortSignal.timeout(7000),
  });
  const result = await response.json();
  if (!response.ok) {
    const status = response.status;
    if ([403, 404, 409].includes(status) && typeof result.detail === "string") {
      return { data: {error: result.detail}, status };
    }
    if (status === 422) return {data: {error: "invalid"}, status: 400};
    throw Error("unavailable");
  }
  return {data: result, status: response.status};
}
