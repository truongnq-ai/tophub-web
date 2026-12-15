import { createHmac, randomUUID } from "node:crypto";
import * as nextHeaders from "next/headers";

export const CLIENT_ID_COOKIE = "tophub_client_id";
export const CLIENT_CONTEXT_HEADER = "X-TopHub-Client-Context";

function extractClientIp(headerStore: { get: (name: string) => string | null }): string {
  const vercelIp = headerStore.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (vercelIp) return vercelIp;
  const xff = headerStore.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headerStore.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export async function getSignedClientContextHeaders(
  options?: { createCookieIfMissing?: boolean },
): Promise<Record<string, string> | undefined> {
  const authSecret = process.env.AUTH_SECRET?.trim();
  if (!authSecret) return undefined;

  try {
    const cookieStore = typeof nextHeaders.cookies === "function" ? nextHeaders.cookies() : null;
    const headerStore = typeof nextHeaders.headers === "function" ? nextHeaders.headers() : null;
    if (!cookieStore || !headerStore) return undefined;

    let clientId = cookieStore.get(CLIENT_ID_COOKIE)?.value?.trim();
    const shouldCreate = options?.createCookieIfMissing !== false;
    if (!clientId) {
      if (!shouldCreate) return undefined;
      clientId = randomUUID();
      try {
        cookieStore.set(CLIENT_ID_COOKIE, clientId, {
          path: "/",
          httpOnly: true,
          maxAge: 365 * 86400,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
        });
      } catch {
        // Cookies cannot be mutated inside RSC read-only renders; proceed with ephemeral clientId
      }
    }

    const rawIp = extractClientIp(headerStore);
    const ipHash = createHmac("sha256", authSecret).update(rawIp).digest("hex");
    const payload = {
      client_id: clientId,
      ip_hash: ipHash,
      ts: Date.now(),
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = createHmac("sha256", authSecret).update(payloadB64).digest("base64url");

    return {
      [CLIENT_CONTEXT_HEADER]: `${payloadB64}.${signature}`,
    };
  } catch {
    return undefined;
  }
}
