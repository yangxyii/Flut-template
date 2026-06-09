import type {
  CameraId,
  RuntimeAlert,
  RuntimeCamera,
  TemplateConfig,
} from "@/lib/projects/types";
import { CAMERA_ORDER } from "@/lib/projects/types";

const REQUEST_TIMEOUT_MS = 10000;

export class RuntimeClientError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    public readonly tokenInvalid = false,
  ) {
    super(message);
    this.name = "RuntimeClientError";
  }
}

export type AddingDevice = {
  physicalId: string;
  deviceName: string;
  deviceType: string;
  deviceModel: string;
  imageUrl: string | null;
  state: number | null;
  raw: Record<string, unknown>;
};

export type DeviceAddMode = {
  addingToken: string;
  addMode: string;
  raw: Record<string, unknown>;
};

function clean(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function numberString(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return clean(value);
}

function normalizeBaseUrl(value: string) {
  const baseUrl = value.trim().replace(/\/+$/, "");
  if (!baseUrl) throw new RuntimeClientError("App server is not configured for this app.");
  return baseUrl;
}

function maybeBaseUrl(value: string) {
  return value.trim().replace(/\/+$/, "");
}

function readResultCode(body: Record<string, unknown>) {
  const result = body.result ?? body.status ?? body.code;
  return typeof result === "string" || typeof result === "number" ? String(result) : "";
}

function readErrorMessage(body: Record<string, unknown>) {
  for (const key of ["detail", "message", "msg", "error"]) {
    const value = body[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function firstArray(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is Record<string, unknown> =>
      Boolean(item && typeof item === "object" && !Array.isArray(item)),
    );
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const body = value as Record<string, unknown>;
  for (const key of [
    "devices",
    "device_list",
    "dev_list",
    "devs",
    "adding_devs",
    "addingDevices",
    "list",
    "items",
    "rows",
    "messages",
    "records",
    "record_list",
    "result_data",
    "data",
  ]) {
    const found = firstArray(body[key]);
    if (found.length) return found;
  }
  return [];
}

async function postRuntime(
  baseUrl: string,
  path: string,
  payload: Record<string, unknown>,
) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;

  try {
    response = await fetch(`${normalizeBaseUrl(baseUrl)}${path}`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new RuntimeClientError("App server did not respond.");
    }
    throw new RuntimeClientError("Cannot reach app server. Check CORS and the API host.");
  } finally {
    window.clearTimeout(timeout);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    if (!response.ok) throw new RuntimeClientError("App server request failed.", response.status);
  }

  const result = readResultCode(body);
  const tokenInvalid = response.status === 401 || result === "1002";
  if (!response.ok || (result && result !== "ok" && result !== "0" && result !== "200")) {
    throw new RuntimeClientError(
      readErrorMessage(body) || (tokenInvalid ? "Session expired." : "App server request failed."),
      response.status,
      tokenInvalid,
    );
  }

  return body;
}

async function postRuntimeForm(
  baseUrl: string,
  path: string,
  payload: Record<string, unknown>,
) {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;

  try {
    response = await fetch(`${normalizeBaseUrl(baseUrl)}${path}`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: new URLSearchParams(
        Object.entries(payload).map(([key, value]) => [key, String(value ?? "")]),
      ),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new RuntimeClientError("App server did not respond.");
    }
    throw new RuntimeClientError("Cannot reach app server. Check CORS and the API host.");
  } finally {
    window.clearTimeout(timeout);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    if (!response.ok) throw new RuntimeClientError("App server request failed.", response.status);
  }

  const result = readResultCode(body);
  const tokenInvalid = response.status === 401 || result === "1002";
  if (!response.ok || (result && result !== "ok" && result !== "0" && result !== "200")) {
    throw new RuntimeClientError(
      readErrorMessage(body) || (tokenInvalid ? "Session expired." : "App server request failed."),
      response.status,
      tokenInvalid,
    );
  }

  return body;
}

function pickUrl(item: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = clean(item[key]);
    if (/^https?:\/\//i.test(value)) return value;
  }
  return null;
}

function getWhepUrl(config: TemplateConfig, item: Record<string, unknown>, backendId: string) {
  const baseUrl = maybeBaseUrl(config.backend.whepBaseUrl);
  const explicitUrl = pickUrl(item, [
    "whep_url",
    "webrtc_whep_url",
    "webrtc_whep",
    "whep",
  ]);
  if (explicitUrl) return explicitUrl;
  if (!baseUrl) return null;
  const explicitPath =
    clean(item.whep_path) ||
    clean(item.webrtc_path) ||
    clean(item.stream_path) ||
    clean(item.live_path);
  if (explicitPath) {
    return `${baseUrl}/${encodeURIComponent(explicitPath.replace(/^\/+|\/+$/g, ""))}/whep`;
  }
  if (!backendId) return null;
  return `${baseUrl}/${encodeURIComponent(backendId)}/whep`;
}

function getStorageFileUrl(
  config: TemplateConfig,
  accessToken: string,
  physicalId: string,
  filePath: string | null,
) {
  if (!filePath) return null;
  if (/^https?:\/\//i.test(filePath)) return filePath;
  const url = new URL(`${normalizeBaseUrl(config.backend.hosts.storageBaseUrl)}/storage/get_file`);
  url.searchParams.set("token", accessToken);
  url.searchParams.set("physical_id", physicalId);
  url.searchParams.set("url", filePath);
  return url.toString();
}

function isOnline(item: Record<string, unknown>) {
  const candidates = [item.online, item.is_online, item.status, item.conn_status, item.device_status];
  return candidates.some((value) => {
    if (typeof value === "boolean") return value;
    const text = String(value ?? "").toLowerCase();
    return text === "1" || text === "true" || text === "online" || text === "ok";
  });
}

function toRuntimeCamera(
  item: Record<string, unknown>,
  slotId: CameraId,
  config: TemplateConfig,
  accessToken: string,
): RuntimeCamera {
  const fallback = config.cameras.find((camera) => camera.id === slotId);
  const backendId =
    clean(item.physical_id) ||
    clean(item.device_id) ||
    clean(item.id) ||
    clean(item.sn) ||
    slotId;
  const label =
    clean(item.nick_name) ||
    clean(item.device_name) ||
    clean(item.name) ||
    clean(item.alias) ||
    fallback?.label ||
    backendId;

  return {
    slotId,
    backendId,
    label,
    online: isOnline(item),
    snapshotUrl:
      pickUrl(item, ["cover_url", "snapshot_url", "img_url", "image_url", "pic_url"]) ||
      getStorageFileUrl(config, accessToken, backendId, clean(item.pic_url) || null),
    liveUrl:
      pickUrl(item, config.backend.liveUrlFieldPreference) ||
      (isOnline(item) ? getWhepUrl(config, item, backendId) : null),
    raw: item,
  };
}

function getAlertCameraLabel(item: Record<string, unknown>) {
  return clean(item.device_name) || clean(item.nick_name) || clean(item.camera_name) || null;
}

function toRuntimeAlert(item: Record<string, unknown>, config: TemplateConfig): RuntimeAlert {
  const cameraBackendId =
    clean(item.physical_id) || clean(item.device_id) || clean(item.camera_id) || null;
  const cameraLabel = getAlertCameraLabel(item);
  const createdAt =
    clean(item.create_time) ||
    clean(item.createtime) ||
    clean(item.start_time) ||
    clean(item.time) ||
    null;
  const title = clean(item.title) || clean(item.event_type) || clean(item.type) || "Camera event";

  return {
    id: clean(item.id) || clean(item.msg_id) || `${cameraBackendId ?? "alert"}-${createdAt ?? Date.now()}`,
    cameraBackendId,
    cameraLabel,
    title,
    summary: clean(item.summary) || clean(item.content) || clean(item.message) || title,
    createdAt,
    thumbnailUrl: pickUrl(item, ["thumb_url", "thumbnail_url", "snapshot_url", "img_url", "image_url"]),
    clipUrl: pickUrl(item, [...config.backend.liveUrlFieldPreference, "clip_url", "video_url", "play_url"]),
    raw: item,
  };
}

function toAddingDevice(item: Record<string, unknown>, config: TemplateConfig, accessToken: string): AddingDevice | null {
  const physicalId =
    clean(item.physical_id) ||
    clean(item.physicalId) ||
    clean(item.device_id) ||
    clean(item.deviceId) ||
    clean(item.dev_id) ||
    clean(item.devId) ||
    clean(item.sn) ||
    clean(item.device_sn) ||
    clean(item.deviceSn) ||
    clean(item.id);
  if (!physicalId) return null;
  const deviceModel = clean(item.device_model) || clean(item.model) || clean(item.sku) || "";
  const deviceName =
    clean(item.device_name) ||
    clean(item.nick_name) ||
    clean(item.name) ||
    deviceModel ||
    physicalId;
  const stateRaw = numberString(item.device_state);
  const state = stateRaw ? Number(stateRaw) : null;
  return {
    physicalId,
    deviceName,
    deviceType: numberString(item.device_type),
    deviceModel,
    imageUrl:
      pickUrl(item, ["pic_url", "image_url", "img_url", "icon_url"]) ||
      getStorageFileUrl(config, accessToken, physicalId, clean(item.pic_url) || null),
    state: Number.isFinite(state) ? state : null,
    raw: item,
  };
}

function nestedObject(value: Record<string, unknown>, key: string) {
  const nested = value[key];
  return nested && typeof nested === "object" && !Array.isArray(nested)
    ? (nested as Record<string, unknown>)
    : {};
}

function findStringDeep(value: unknown, keys: string[]): string {
  if (!value || typeof value !== "object") return "";
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findStringDeep(item, keys);
      if (found) return found;
    }
    return "";
  }

  const record = value as Record<string, unknown>;
  for (const key of keys) {
    const found = clean(record[key]);
    if (found) return found;
  }
  for (const item of Object.values(record)) {
    const found = findStringDeep(item, keys);
    if (found) return found;
  }
  return "";
}

export async function getDeviceAddMode(config: TemplateConfig, accessToken: string) {
  const body = await postRuntimeForm(config.backend.hosts.deviceBaseUrl, "/device/get_devadd_info", {
    token: accessToken,
    tokenid: accessToken,
  });
  const data = nestedObject(body, "data");
  return {
    addingToken: findStringDeep(body, ["adding_token", "addingToken", "add_token", "addDeviceToken", "add_device_token"]),
    addMode: numberString(data.add_mode) || numberString(data.addMode) || numberString(body.add_mode),
    raw: body,
  } satisfies DeviceAddMode;
}

export async function listCameras(config: TemplateConfig, accessToken: string) {
  const body = await postRuntime(config.backend.hosts.deviceBaseUrl, "/device/device_list", {
    token: accessToken,
    start: 0,
    count: 100,
  });
  return firstArray(body).slice(0, CAMERA_ORDER.length).map((item, index) =>
    toRuntimeCamera(item, CAMERA_ORDER[index], config, accessToken),
  );
}

export async function listAlerts(config: TemplateConfig, accessToken: string) {
  const body = await postRuntimeForm(config.backend.hosts.alarmBaseUrl, "/message/search", {
    token: accessToken,
    tokenid: accessToken,
    start: 0,
    count: 30,
  });
  return firstArray(body).map((item) => toRuntimeAlert(item, config));
}

export async function getAddingDevices(config: TemplateConfig, accessToken: string) {
  const body = await postRuntimeForm(config.backend.hosts.deviceBaseUrl, "/device/get_adding_devs", {
    token: accessToken,
    tokenid: accessToken,
  });
  return firstArray(body)
    .map((item) => toAddingDevice(item, config, accessToken))
    .filter((item): item is AddingDevice => Boolean(item));
}

export async function addDevice(input: {
  config: TemplateConfig;
  accessToken: string;
  physicalId: string;
  deviceName: string;
  timeZone: string;
  localPassword: string;
}) {
  const list = JSON.stringify([
    {
      physical_id: input.physicalId,
      device_name: input.deviceName,
      time_zone: input.timeZone,
      local_pwd: input.localPassword,
    },
  ]);
  const body = await postRuntimeForm(input.config.backend.hosts.deviceBaseUrl, "/device/device_add", {
    token: input.accessToken,
    tokenid: input.accessToken,
    list,
  });
  const resultItems = firstArray(body);
  const failedItem = resultItems.find((item) => {
    const result = numberString(item.result);
    return result && result !== "0" && result !== "100100039";
  });
  if (failedItem) {
    const result = numberString(failedItem.result);
    const message =
      readErrorMessage(failedItem) ||
      (result === "100100057"
        ? "This camera is linked to another account."
        : result === "100100058"
          ? "The camera is not connected to the internet yet."
          : "Could not add this camera.");
    throw new RuntimeClientError(message);
  }
  return body;
}

export async function listRecordDates(
  config: TemplateConfig,
  accessToken: string,
  physicalId: string,
  channelId = 0,
) {
  return postRuntime(config.backend.hosts.deviceBaseUrl, "/device/record_date", {
    token: accessToken,
    physical_id: physicalId,
    channel_id: channelId,
  });
}

export async function listRecordClips(
  config: TemplateConfig,
  accessToken: string,
  physicalId: string,
  channelId = 0,
) {
  const body = await postRuntime(config.backend.hosts.deviceBaseUrl, "/device/record_list", {
    token: accessToken,
    physical_id: physicalId,
    channel_id: channelId,
    record_cloud: 1,
    record_date: new Date().toISOString().slice(0, 10).replace(/-/g, ""),
  });
  return firstArray(body).map((item) => toRuntimeAlert(item, config));
}

export async function createClip(input: {
  config: TemplateConfig;
  accessToken: string;
  physicalId: string;
  startTime: string;
  timeLength: number;
  clipName: string;
}) {
  return postRuntime(input.config.backend.hosts.deviceBaseUrl, "/device/video_clip", {
    token: input.accessToken,
    physical_id: input.physicalId,
    start_time: input.startTime,
    time_length: input.timeLength,
    clip_name: input.clipName,
    attach_osd: false,
  });
}

export function mergeRuntimeCameras(config: TemplateConfig, runtimeCameras: RuntimeCamera[]) {
  if (!runtimeCameras.length) return config.cameras;
  return runtimeCameras.map((runtime, index) => {
    const fallback =
      config.cameras.find((camera) => camera.id === runtime.slotId) ??
      config.cameras[index] ??
      config.cameras[0];

    return {
      ...fallback,
      id: runtime.slotId,
      label: runtime.label,
      placeholderImage: runtime.snapshotUrl ?? fallback.placeholderImage,
      enabled: true,
      configInput: runtime.backendId,
    };
  });
}

export function formatRuntimeTime(value: string | null) {
  if (!value) return "";
  const numeric = Number(value);
  const date = Number.isFinite(numeric)
    ? new Date(numeric > 10_000_000_000 ? numeric : numeric * 1000)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}
