import { requireIdentity, type VerifiedIdentity } from "../../cursor/identity";

export const noStore = { "cache-control": "private, no-store" };

export async function requireViewer(
  request: Request,
): Promise<VerifiedIdentity | Response> {
  return requireIdentity(request);
}

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: noStore });
}

export function errorJson(message: string, status: number): Response {
  return json({ error: message }, status);
}
