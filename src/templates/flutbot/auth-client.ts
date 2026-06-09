import type { AuthUser, RuntimeServices, TemplateConfig } from "@/lib/projects/types";

export type AuthSession = {
  token_type: "bearer";
  session_id: string;
  access_token: string;
  access_token_expires_in: number;
  refresh_token: string;
  refresh_token_expires_in: number;
  user: AuthUser;
  runtimeServices?: RuntimeServices;
  hostList?: Record<string, unknown>;
};

type AuthConfig = TemplateConfig["auth"];
const AUTH_REQUEST_TIMEOUT_MS = 10000;
const CLIENT_UUID_KEY = "flutbot.zmodo.clientUuid";
const CLIENT_VERSION = "1.0.0";

export class AuthClientError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "AuthClientError";
  }
}

function getApiBaseUrl(config: AuthConfig) {
  const apiBaseUrl = config.apiBaseUrl.trim();
  if (!apiBaseUrl) {
    throw new AuthClientError("App server is not configured for this app.");
  }
  return apiBaseUrl.replace(/\/+$/, "");
}

function normalizeString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function getClientKey(config: AuthConfig) {
  return config.clientKey.trim() || "default-mobile-app";
}

function getClientUuid() {
  if (typeof window === "undefined") return "web-preview";
  const existing = window.localStorage.getItem(CLIENT_UUID_KEY);
  if (existing) return existing;
  const next =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `web_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  window.localStorage.setItem(CLIENT_UUID_KEY, next);
  return next;
}

function getClientMeta(config: AuthConfig) {
  return {
    client_key: getClientKey(config),
    client: 1,
    platform: 1,
    language: "en",
    offset_second: new Date().getTimezoneOffset() * -60,
    app_version: CLIENT_VERSION,
    app_info: JSON.stringify({
      app_name: "IOTEK Vision",
      app_version: CLIENT_VERSION,
      platform: "web",
    }),
    cid: 0,
    client_uuid: getClientUuid(),
    client_version: CLIENT_VERSION,
  };
}

function add32(a: number, b: number) {
  const lsw = (a & 0xffff) + (b & 0xffff);
  const msw = (a >> 16) + (b >> 16) + (lsw >> 16);
  return (msw << 16) | (lsw & 0xffff);
}

function rotateLeft(value: number, count: number) {
  return (value << count) | (value >>> (32 - count));
}

function md5Step(
  q: number,
  a: number,
  b: number,
  x: number,
  s: number,
  t: number,
) {
  return add32(rotateLeft(add32(add32(a, q), add32(x, t)), s), b);
}

function ff(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
  return md5Step((b & c) | (~b & d), a, b, x, s, t);
}

function gg(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
  return md5Step((b & d) | (c & ~d), a, b, x, s, t);
}

function hh(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
  return md5Step(b ^ c ^ d, a, b, x, s, t);
}

function ii(a: number, b: number, c: number, d: number, x: number, s: number, t: number) {
  return md5Step(c ^ (b | ~d), a, b, x, s, t);
}

function wordToHex(value: number) {
  let output = "";
  for (let i = 0; i < 4; i += 1) {
    output += ((value >> (i * 8 + 4)) & 0x0f).toString(16);
    output += ((value >> (i * 8)) & 0x0f).toString(16);
  }
  return output;
}

function md5(input: string) {
  const bytes = new TextEncoder().encode(input);
  const words: number[] = [];
  for (let i = 0; i < bytes.length; i += 1) {
    words[i >> 2] = (words[i >> 2] || 0) | (bytes[i] << ((i % 4) * 8));
  }

  const bitLength = bytes.length * 8;
  words[bitLength >> 5] = (words[bitLength >> 5] || 0) | (0x80 << (bitLength % 32));
  words[(((bitLength + 64) >>> 9) << 4) + 14] = bitLength;

  let a = 0x67452301;
  let b = 0xefcdab89;
  let c = 0x98badcfe;
  let d = 0x10325476;

  for (let i = 0; i < words.length; i += 16) {
    const oldA = a;
    const oldB = b;
    const oldC = c;
    const oldD = d;
    const x = (index: number) => words[i + index] || 0;

    a = ff(a, b, c, d, x(0), 7, -680876936);
    d = ff(d, a, b, c, x(1), 12, -389564586);
    c = ff(c, d, a, b, x(2), 17, 606105819);
    b = ff(b, c, d, a, x(3), 22, -1044525330);
    a = ff(a, b, c, d, x(4), 7, -176418897);
    d = ff(d, a, b, c, x(5), 12, 1200080426);
    c = ff(c, d, a, b, x(6), 17, -1473231341);
    b = ff(b, c, d, a, x(7), 22, -45705983);
    a = ff(a, b, c, d, x(8), 7, 1770035416);
    d = ff(d, a, b, c, x(9), 12, -1958414417);
    c = ff(c, d, a, b, x(10), 17, -42063);
    b = ff(b, c, d, a, x(11), 22, -1990404162);
    a = ff(a, b, c, d, x(12), 7, 1804603682);
    d = ff(d, a, b, c, x(13), 12, -40341101);
    c = ff(c, d, a, b, x(14), 17, -1502002290);
    b = ff(b, c, d, a, x(15), 22, 1236535329);

    a = gg(a, b, c, d, x(1), 5, -165796510);
    d = gg(d, a, b, c, x(6), 9, -1069501632);
    c = gg(c, d, a, b, x(11), 14, 643717713);
    b = gg(b, c, d, a, x(0), 20, -373897302);
    a = gg(a, b, c, d, x(5), 5, -701558691);
    d = gg(d, a, b, c, x(10), 9, 38016083);
    c = gg(c, d, a, b, x(15), 14, -660478335);
    b = gg(b, c, d, a, x(4), 20, -405537848);
    a = gg(a, b, c, d, x(9), 5, 568446438);
    d = gg(d, a, b, c, x(14), 9, -1019803690);
    c = gg(c, d, a, b, x(3), 14, -187363961);
    b = gg(b, c, d, a, x(8), 20, 1163531501);
    a = gg(a, b, c, d, x(13), 5, -1444681467);
    d = gg(d, a, b, c, x(2), 9, -51403784);
    c = gg(c, d, a, b, x(7), 14, 1735328473);
    b = gg(b, c, d, a, x(12), 20, -1926607734);

    a = hh(a, b, c, d, x(5), 4, -378558);
    d = hh(d, a, b, c, x(8), 11, -2022574463);
    c = hh(c, d, a, b, x(11), 16, 1839030562);
    b = hh(b, c, d, a, x(14), 23, -35309556);
    a = hh(a, b, c, d, x(1), 4, -1530992060);
    d = hh(d, a, b, c, x(4), 11, 1272893353);
    c = hh(c, d, a, b, x(7), 16, -155497632);
    b = hh(b, c, d, a, x(10), 23, -1094730640);
    a = hh(a, b, c, d, x(13), 4, 681279174);
    d = hh(d, a, b, c, x(0), 11, -358537222);
    c = hh(c, d, a, b, x(3), 16, -722521979);
    b = hh(b, c, d, a, x(6), 23, 76029189);
    a = hh(a, b, c, d, x(9), 4, -640364487);
    d = hh(d, a, b, c, x(12), 11, -421815835);
    c = hh(c, d, a, b, x(15), 16, 530742520);
    b = hh(b, c, d, a, x(2), 23, -995338651);

    a = ii(a, b, c, d, x(0), 6, -198630844);
    d = ii(d, a, b, c, x(7), 10, 1126891415);
    c = ii(c, d, a, b, x(14), 15, -1416354905);
    b = ii(b, c, d, a, x(5), 21, -57434055);
    a = ii(a, b, c, d, x(12), 6, 1700485571);
    d = ii(d, a, b, c, x(3), 10, -1894986606);
    c = ii(c, d, a, b, x(10), 15, -1051523);
    b = ii(b, c, d, a, x(1), 21, -2054922799);
    a = ii(a, b, c, d, x(8), 6, 1873313359);
    d = ii(d, a, b, c, x(15), 10, -30611744);
    c = ii(c, d, a, b, x(6), 15, -1560198380);
    b = ii(b, c, d, a, x(13), 21, 1309151649);
    a = ii(a, b, c, d, x(4), 6, -145523070);
    d = ii(d, a, b, c, x(11), 10, -1120210379);
    c = ii(c, d, a, b, x(2), 15, 718787259);
    b = ii(b, c, d, a, x(9), 21, -343485551);

    a = add32(a, oldA);
    b = add32(b, oldB);
    c = add32(c, oldC);
    d = add32(d, oldD);
  }

  return `${wordToHex(a)}${wordToHex(b)}${wordToHex(c)}${wordToHex(d)}`;
}

function getStatusMessage(status: number) {
  if (status === 400) return "The app client is not configured on the server.";
  if (status === 401) return "The account, password, or session is invalid.";
  if (status === 403) return "This user or client is disabled.";
  if (status === 409) return "That username or email already exists.";
  if (status === 422) return "Check the form fields and try again.";
  return "Authentication request failed.";
}

function readResultCode(body: Record<string, unknown>) {
  const result = body.result ?? body.status ?? body.code;
  return typeof result === "string" || typeof result === "number" ? String(result) : "";
}

function readErrorMessage(body: Record<string, unknown>) {
  const candidates = [
    body.detail,
    body.message,
    body.msg,
    body.error,
    typeof body.error === "object" && body.error ? (body.error as { message?: unknown }).message : null,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  return "";
}

function getNestedObject(body: Record<string, unknown>) {
  for (const key of ["data", "user", "account"]) {
    const value = body[key];
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return value as Record<string, unknown>;
    }
  }
  return body;
}

function pickString(...values: unknown[]) {
  for (const value of values) {
    const normalized = normalizeString(value);
    if (normalized) return normalized;
  }
  return "";
}

function normalizeUser(body: Record<string, unknown>, fallbackAccount = ""): AuthUser {
  const nested = getNestedObject(body);
  const id =
    pickString(
      body.user_id,
      body.userid,
      body.uid,
      body.userId,
      body.userID,
      body.id,
      nested.user_id,
      nested.userid,
      nested.uid,
      nested.userId,
      nested.userID,
      nested.id,
    ) ||
    fallbackAccount ||
    "zmodo-user";
  const email = pickString(body.email, nested.email) || (fallbackAccount.includes("@") ? fallbackAccount : "");
  const username =
    pickString(
      body.username,
      body.name,
      body.nick_name,
      body.nickname,
      body.account,
      nested.username,
      nested.name,
      nested.nick_name,
      nested.nickname,
      nested.account,
    ) ||
    (email ? email.split("@")[0] : fallbackAccount) ||
    "Camera user";

  return {
    id,
    username,
    email,
    addingToken: pickString(
      body.adding_token,
      body.addingToken,
      body.add_token,
      body.addDeviceToken,
      body.add_device_token,
      nested.adding_token,
      nested.addingToken,
      nested.add_token,
      nested.addDeviceToken,
      nested.add_device_token,
    ),
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

function readToken(body: Record<string, unknown>) {
  const nested = getNestedObject(body);
  return (
    normalizeString(body.token) ||
    normalizeString(body.tokenid) ||
    normalizeString(body.token_id) ||
    normalizeString(body.access_token) ||
    normalizeString(nested.token) ||
    normalizeString(nested.tokenid) ||
    normalizeString(nested.token_id) ||
    normalizeString(nested.access_token)
  );
}

function readRefreshToken(body: Record<string, unknown>, accessToken: string) {
  const nested = getNestedObject(body);
  return (
    normalizeString(body.refresh_token) ||
    normalizeString(body.login_cert) ||
    normalizeString(nested.refresh_token) ||
    normalizeString(nested.login_cert) ||
    accessToken
  );
}

function readHostList(body: Record<string, unknown>): Record<string, unknown> | null {
  const nested = getNestedObject(body);
  const raw = body.host_list ?? body.hostList ?? nested.host_list ?? nested.hostList;
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : null;
}

function readHost(value: unknown): string {
  if (typeof value === "string" && value.trim()) return value.trim().replace(/\/+$/, "");
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = readHost(item);
      if (found) return found;
    }
  }
  if (value && typeof value === "object") {
    const raw = value as Record<string, unknown>;
    for (const key of ["base_url", "baseUrl", "url", "host"]) {
      const found = readHost(raw[key]);
      if (found) return found;
    }
  }
  return "";
}

function normalizeHostListServices(
  hostList: Record<string, unknown> | null,
  identityBaseUrl: string,
): RuntimeServices | undefined {
  if (!hostList) return identityBaseUrl ? { identity: { baseUrl: identityBaseUrl } } : undefined;
  const identity = readHost(hostList.app_address) || readHost(hostList.appAddress) || identityBaseUrl;
  const devices = readHost(hostList.mng_address) || readHost(hostList.mngAddress);
  const events = readHost(hostList.alarm_address) || readHost(hostList.alarmAddress);
  const assets =
    readHost(hostList.file_server) ||
    readHost(hostList.fileServer) ||
    readHost(hostList.storage_address) ||
    readHost(hostList.storageAddress) ||
    events;

  const services: RuntimeServices = {};
  if (identity) services.identity = { baseUrl: identity };
  if (devices) services.devices = { baseUrl: devices };
  if (events) services.events = { baseUrl: events };
  if (assets) services.assets = { baseUrl: assets };
  return Object.keys(services).length ? services : undefined;
}

function normalizeSession(
  body: Record<string, unknown>,
  fallbackAccount = "",
  identityBaseUrl = "",
): AuthSession {
  const accessToken = readToken(body);
  if (!accessToken) {
    throw new AuthClientError("The app server did not return a valid token.", 502);
  }

  const refreshToken = readRefreshToken(body, accessToken);
  const hostList = readHostList(body);
  const session: AuthSession = {
    token_type: "bearer",
    session_id: accessToken,
    access_token: accessToken,
    access_token_expires_in: 60 * 60,
    refresh_token: refreshToken,
    refresh_token_expires_in: 60 * 60 * 24 * 30,
    user: normalizeUser(body, fallbackAccount),
  };
  const runtimeServices = normalizeHostListServices(hostList, identityBaseUrl);
  if (runtimeServices) session.runtimeServices = runtimeServices;
  if (hostList) session.hostList = hostList;
  return session;
}

async function postZmodo<T>(
  config: AuthConfig,
  path: string,
  payload: Record<string, unknown>,
  fallbackAccount = "",
) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS);
  const apiBaseUrl = getApiBaseUrl(config);

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new AuthClientError("Auth server did not respond. Try again.");
    }
    throw new AuthClientError("Cannot reach app server. Check CORS and the API host.");
  } finally {
    window.clearTimeout(timeout);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    if (!response.ok) throw new AuthClientError(getStatusMessage(response.status), response.status);
  }

  const result = readResultCode(body);
  if (!response.ok || (result && result !== "ok" && result !== "0" && result !== "200")) {
    throw new AuthClientError(
      readErrorMessage(body) || getStatusMessage(response.status || 500),
      response.status,
    );
  }

  if (path.includes("login") || path === "/user/register") {
    return normalizeSession(body, fallbackAccount, apiBaseUrl) as T;
  }
  return body as T;
}

export function register(config: AuthConfig, input: {
  username: string;
  email: string;
  password: string;
}) {
  const email = input.email.trim();
  return postZmodo<AuthSession>(config, "/user/register", {
    username: input.username.trim(),
    email,
    password: md5(input.password),
    ...getClientMeta(config),
  }, email);
}

export function login(config: AuthConfig, input: {
  account: string;
  password: string;
}) {
  const account = input.account.trim();
  return postZmodo<AuthSession>(config, "/user/user_login", {
    email: account,
    password: md5(input.password),
    ...getClientMeta(config),
  }, account);
}

export function refresh(config: AuthConfig, refreshToken: string) {
  return postZmodo<AuthSession>(config, "/user/refresh_login", {
    token: refreshToken,
    refresh_token: refreshToken,
    ...getClientMeta(config),
  });
}

export function logout(config: AuthConfig, refreshToken: string) {
  return postZmodo<{ detail: string }>(config, "/user/user_logout", {
    token: refreshToken,
    refresh_token: refreshToken,
  });
}

export function me(_config: AuthConfig, _accessToken: string) {
  return Promise.reject(new AuthClientError("Profile endpoint is not available for this app server."));
}
