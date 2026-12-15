import { lookup } from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
]);

function normalizeHostname(hostname: string): string {
  // Node.js URL.hostname wraps IPv6 literals in brackets, e.g. "[::1]"
  return hostname.replace(/^\[|\]$/g, "").toLowerCase();
}

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }

  const [a, b] = parts;

  // 0.0.0.0/8 (Current network)
  if (a === 0) return true;
  // 10.0.0.0/8 (Private)
  if (a === 10) return true;
  // 100.64.0.0/10 (Carrier-grade NAT)
  if (a === 100 && b >= 64 && b <= 127) return true;
  // 127.0.0.0/8 (Loopback)
  if (a === 127) return true;
  // 169.254.0.0/16 (Link-local / Cloud metadata)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 (Private)
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.0.0.0/24, 192.0.2.0/24 (IETF / TEST-NET)
  if (a === 192 && b === 0) return true;
  // 192.168.0.0/16 (Private)
  if (a === 192 && b === 168) return true;
  // 198.18.0.0/15 (Benchmarking)
  if (a === 198 && (b === 18 || b === 19)) return true;
  // 224.0.0.0/4 & 240.0.0.0/4 (Multicast & Reserved)
  if (a >= 224) return true;

  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase().split("%")[0];

  if (normalized === "::" || normalized === "::1") return true;

  // IPv4-mapped IPv6 addresses: e.g. "::ffff:127.0.0.1"
  if (normalized.startsWith("::ffff:")) {
    const mappedPart = normalized.slice(7);
    if (net.isIPv4(mappedPart)) {
      return isPrivateIPv4(mappedPart);
    }
    return true;
  }

  // Unique local addresses (fc00::/7 -> fc.. or fd..)
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;

  // Link-local addresses (fe80::/10 -> fe80..febf)
  if (/^fe[89ab][0-9a-f]/i.test(normalized)) return true;

  // Multicast (ff00::/8)
  if (normalized.startsWith("ff")) return true;

  return false;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const ipVersion = net.isIP(ip);
  if (ipVersion === 4) return isPrivateIPv4(ip);
  if (ipVersion === 6) return isPrivateIPv6(ip);
  return true;
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new SsrfError("INVALID_URL", "Invalid URL format.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new SsrfError(
      "INVALID_URL",
      "Only http:// and https:// URLs are allowed."
    );
  }

  if (parsed.username || parsed.password) {
    throw new SsrfError(
      "INVALID_URL",
      "URLs with embedded credentials are not allowed."
    );
  }

  const hostname = normalizeHostname(parsed.hostname);

  if (
    !hostname ||
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new SsrfError(
      "SSRF_BLOCKED",
      "Access to local or internal hostnames is not permitted."
    );
  }

  // If the hostname is already an IP literal, validate it directly
  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new SsrfError(
        "SSRF_BLOCKED",
        "Access to private or reserved IP addresses is not permitted."
      );
    }
    return parsed;
  }

  // Resolve DNS records and ensure none resolve to private/reserved IPs
  let records: Array<{ address: string; family: number }>;
  try {
    records = await lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new SsrfError(
      "DNS_RESOLUTION_FAILED",
      `Could not resolve domain "${hostname}".`
    );
  }

  if (records.length === 0) {
    throw new SsrfError(
      "DNS_RESOLUTION_FAILED",
      `No DNS records found for "${hostname}".`
    );
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new SsrfError(
        "SSRF_BLOCKED",
        "Target domain resolves to a private or reserved IP address."
      );
    }
  }

  return parsed;
}

export class SsrfError extends Error {
  readonly code: "INVALID_URL" | "SSRF_BLOCKED" | "DNS_RESOLUTION_FAILED";

  constructor(
    code: "INVALID_URL" | "SSRF_BLOCKED" | "DNS_RESOLUTION_FAILED",
    message: string
  ) {
    super(message);
    this.name = "SsrfError";
    this.code = code;
  }
}