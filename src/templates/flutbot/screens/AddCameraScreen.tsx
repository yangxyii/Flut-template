import { useEffect, useMemo, useState } from "react";

import { ArrowLeft, CheckCircle2, Loader2, Plus, RefreshCcw, Wifi } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

import type { AuthUser, TemplateConfig } from "@/lib/projects/types";
import type { FlutbotPalette } from "@/templates/flutbot/default-config";
import {
  addDevice,
  getAddingDevices,
  getDeviceAddMode,
  listCameras,
  RuntimeClientError,
  type AddingDevice,
} from "@/templates/flutbot/runtime-client";

type AddCameraScreenProps = {
  config: TemplateConfig;
  palette: FlutbotPalette;
  authUser: AuthUser | null;
  accessToken: string | null;
  onBack: () => void;
  onCameraAdded: () => Promise<void> | void;
};

type AddCameraStep = "wifi" | "qr" | "name" | "success";

const POLL_INTERVAL_MS = 2000;
const POLL_TIMEOUT_MS = 180000;

function getDeviceLocalPassword(user: AuthUser | null) {
  return user?.username?.trim() || user?.email?.trim() || user?.id?.trim() || "";
}

function getTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function getDeviceError(devices: AddingDevice[]) {
  return devices.some((device) => device.state === 2)
    ? "This camera is linked to another account."
    : null;
}

export function AddCameraScreen({
  config,
  palette,
  authUser,
  accessToken,
  onBack,
  onCameraAdded,
}: AddCameraScreenProps) {
  const [step, setStep] = useState<AddCameraStep>("wifi");
  const [wifiName, setWifiName] = useState("");
  const [wifiPassword, setWifiPassword] = useState("");
  const [foundDevice, setFoundDevice] = useState<AddingDevice | null>(null);
  const [deviceName, setDeviceName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [isBinding, setIsBinding] = useState(false);
  const [initialCameraIds, setInitialCameraIds] = useState<Set<string>>(() => new Set());
  const [pairingToken, setPairingToken] = useState("");
  const pairingIdentity = pairingToken;
  const canGenerateQr = Boolean(accessToken && wifiName.trim() && wifiPassword);
  const qrValue = useMemo(
    () => (pairingIdentity ? `1\n${wifiName.trim()}\n${wifiPassword}\n${pairingIdentity}` : ""),
    [pairingIdentity, wifiName, wifiPassword],
  );

  useEffect(() => {
    if (step !== "qr" || !accessToken || !isPolling) return;

    let cancelled = false;
    let elapsed = 0;

    async function poll() {
      if (!accessToken || cancelled) return;
      try {
        const devices = await getAddingDevices(config, accessToken);
        const deviceError = getDeviceError(devices);
        if (deviceError) {
          setError(deviceError);
          setIsPolling(false);
          return;
        }
        const nextDevice = devices.find((device) => device.state !== 2) ?? null;
        if (nextDevice) {
          setFoundDevice(nextDevice);
          setDeviceName(nextDevice.deviceName);
          setError(null);
          setStep("name");
          setIsPolling(false);
          return;
        }
        const cameras = await listCameras(config, accessToken);
        const newCamera = cameras.find((camera) => camera.backendId && !initialCameraIds.has(camera.backendId));
        if (newCamera) {
          await onCameraAdded();
          setError(null);
          setStep("success");
          setIsPolling(false);
          return;
        }
      } catch (pollError) {
        setError(
          pollError instanceof RuntimeClientError || pollError instanceof Error
            ? pollError.message
            : "Cannot reach app server.",
        );
      }

      elapsed += POLL_INTERVAL_MS;
      if (elapsed >= POLL_TIMEOUT_MS) {
        setError("No camera found yet. Check the Wi-Fi password and scan again.");
        setIsPolling(false);
      }
    }

    void poll();
    const interval = window.setInterval(() => void poll(), POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [accessToken, config, initialCameraIds, isPolling, onCameraAdded, step]);

  async function startQrPairing() {
    if (!accessToken) {
      setError("Sign in before adding a camera.");
      return;
    }
    if (!wifiName.trim() || !wifiPassword) {
      setError("Enter Wi-Fi name and password first.");
      return;
    }
    setError(null);
    try {
      const [cameras, addMode] = await Promise.all([listCameras(config, accessToken), getDeviceAddMode(config, accessToken)]);
      setInitialCameraIds(new Set(cameras.map((camera) => camera.backendId).filter(Boolean)));
      if (addMode?.addingToken) {
        setPairingToken(addMode.addingToken);
      } else {
        setError("Cannot generate a pairing QR because the app server did not return an adding token.");
        return;
      }
    } catch (qrError) {
      setInitialCameraIds(new Set());
      setError(
        qrError instanceof RuntimeClientError || qrError instanceof Error
          ? qrError.message
          : "Cannot generate a pairing QR because the app server did not return an adding token.",
      );
      return;
    }
    setStep("qr");
    setFoundDevice(null);
    setIsPolling(true);
  }

  async function bindDevice() {
    if (!accessToken || !foundDevice) return;
    setIsBinding(true);
    setError(null);
    try {
      await addDevice({
        config,
        accessToken,
        physicalId: foundDevice.physicalId,
        deviceName: deviceName.trim() || foundDevice.deviceName,
        timeZone: getTimeZone(),
        localPassword: getDeviceLocalPassword(authUser),
      });
      await onCameraAdded();
      setStep("success");
    } catch (bindError) {
      setError(
        bindError instanceof RuntimeClientError || bindError instanceof Error
          ? bindError.message
          : "Could not add this camera.",
      );
    } finally {
      setIsBinding(false);
    }
  }

  return (
    <div className="flex h-full flex-col" style={{ backgroundColor: palette.bgAlt, color: palette.text }}>
      <div className="flex items-center justify-between border-b px-4 py-4" style={{ borderColor: palette.border }}>
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 w-10 items-center justify-center rounded-full"
          style={{ backgroundColor: palette.surface }}
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="font-bold">Add Camera</div>
        <div className="h-10 w-10" />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        <div className="mb-5 flex items-center gap-3 rounded-[22px] border p-4" style={{ borderColor: palette.border, backgroundColor: palette.surface }}>
          <div className="flex h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: palette.accent, color: "#ffffff" }}>
            <Wifi className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[15px] font-bold">QR Wi-Fi setup</div>
            <div className="mt-1 text-[12px] leading-5" style={{ color: palette.textMuted }}>
              Let the camera scan this phone screen to join your network.
            </div>
          </div>
        </div>

        {step === "wifi" ? (
          <div className="space-y-4">
            <label className="block">
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: palette.textMuted }}>Wi-Fi name</span>
              <input
                value={wifiName}
                onChange={(event) => setWifiName(event.target.value)}
                placeholder="Home Wi-Fi"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="h-12 w-full rounded-[16px] border px-4 text-[14px] outline-none"
                style={{ borderColor: palette.border, backgroundColor: palette.surface, color: palette.text }}
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: palette.textMuted }}>Password</span>
              <input
                value={wifiPassword}
                onChange={(event) => setWifiPassword(event.target.value)}
                placeholder="Wi-Fi password"
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                className="h-12 w-full rounded-[16px] border px-4 text-[14px] outline-none"
                style={{ borderColor: palette.border, backgroundColor: palette.surface, color: palette.text }}
              />
            </label>
            {error ? <div className="rounded-[16px] bg-red-500/10 px-4 py-3 text-[12px] font-semibold text-red-500">{error}</div> : null}
            <button
              type="button"
              onClick={() => void startQrPairing()}
              disabled={!canGenerateQr}
              className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-[18px] text-[14px] font-bold text-white disabled:opacity-45"
              style={{ backgroundColor: palette.accent }}
            >
              <Plus className="h-4 w-4" />
              Generate QR code
            </button>
          </div>
        ) : null}

        {step === "qr" ? (
          <div className="space-y-5 text-center">
            <div className="rounded-[28px] border p-5" style={{ borderColor: palette.border, backgroundColor: palette.surface }}>
              <div className="mx-auto inline-block rounded-[22px] bg-white p-4 leading-none">
                <QRCodeSVG value={qrValue} size={210} bgColor="#ffffff" fgColor="#0f172a" />
              </div>
              <div className="mt-4 text-[13px] font-bold">Show this QR code to the camera</div>
              <div className="mt-2 text-[12px] leading-5" style={{ color: palette.textMuted }}>
                Keep the camera 6-10 inches away from the phone until you hear the setup prompt.
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 text-[12px] font-semibold" style={{ color: palette.textMuted }}>
              {isPolling ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />}
              {isPolling ? "Waiting for camera to come online..." : "Search paused"}
            </div>
            {error ? <div className="rounded-[16px] bg-red-500/10 px-4 py-3 text-[12px] font-semibold text-red-500">{error}</div> : null}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep("wifi");
                  setIsPolling(false);
                  setError(null);
                }}
                className="h-11 rounded-[16px] border text-[13px] font-bold"
                style={{ borderColor: palette.border, backgroundColor: palette.surface, color: palette.text }}
              >
                Check Wi-Fi
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setFoundDevice(null);
                  setIsPolling(true);
                }}
                className="h-11 rounded-[16px] text-[13px] font-bold text-white"
                style={{ backgroundColor: palette.accent }}
              >
                Retry
              </button>
            </div>
          </div>
        ) : null}

        {step === "name" && foundDevice ? (
          <div className="space-y-4">
            <div className="rounded-[22px] border p-4" style={{ borderColor: palette.border, backgroundColor: palette.surface }}>
              <div className="text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: palette.textMuted }}>Camera found</div>
              <div className="mt-2 text-[18px] font-bold">{foundDevice.deviceModel || foundDevice.deviceName}</div>
              <div className="mt-1 break-all text-[12px]" style={{ color: palette.textMuted }}>{foundDevice.physicalId}</div>
            </div>
            <label className="block">
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: palette.textMuted }}>Camera name</span>
              <input
                value={deviceName}
                onChange={(event) => setDeviceName(event.target.value)}
                className="h-12 w-full rounded-[16px] border px-4 text-[14px] outline-none"
                style={{ borderColor: palette.border, backgroundColor: palette.surface, color: palette.text }}
              />
            </label>
            {error ? <div className="rounded-[16px] bg-red-500/10 px-4 py-3 text-[12px] font-semibold text-red-500">{error}</div> : null}
            <button
              type="button"
              onClick={() => void bindDevice()}
              disabled={isBinding}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-[18px] text-[14px] font-bold text-white disabled:opacity-45"
              style={{ backgroundColor: palette.accent }}
            >
              {isBinding ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Add camera
            </button>
          </div>
        ) : null}

        {step === "success" ? (
          <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full text-white" style={{ backgroundColor: palette.accent }}>
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div className="mt-5 text-[22px] font-bold">Camera added</div>
            <div className="mt-2 max-w-[260px] text-[13px] leading-6" style={{ color: palette.textMuted }}>
              Your camera is linked to this account and ready to preview.
            </div>
            <button
              type="button"
              onClick={onBack}
              className="mt-6 h-12 w-full rounded-[18px] text-[14px] font-bold text-white"
              style={{ backgroundColor: palette.accent }}
            >
              Done
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
