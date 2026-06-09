import { useEffect, useRef, useState } from "react";
import { Image } from "../Image";
import { ArrowLeft, BellRing, Plus } from "lucide-react";

import type {
  CameraId,
  GestureType,
  RuntimeCamera,
  SelectableElementId,
  SelectionMode,
  TemplateConfig,
} from "@/lib/projects/types";
import {
  getSelectableTextStyle,
  type FlutbotPalette,
} from "@/templates/flutbot/default-config";
import { InteractiveTarget } from "@/templates/flutbot/InteractiveTarget";
import { mergeRuntimeCameras } from "@/templates/flutbot/runtime-client";

type CameraDetailScreenProps = {
  config: TemplateConfig;
  palette: FlutbotPalette;
  cameraId: CameraId | null;
  runtimeCameras: RuntimeCamera[];
  runtimeLoading: boolean;
  runtimeError: string | null;
  selectionMode: SelectionMode;
  selectedElementId: SelectableElementId | null;
  onBack: () => void;
  onOpenAlert: () => void;
  onSelectCamera: (cameraId: CameraId) => void;
  onAddCamera: () => void;
  onTargetGesture: (elementId: SelectableElementId, gesture: GestureType) => boolean;
  onPickElement: (elementId: SelectableElementId) => void;
};

function formatClock() {
  return new Date().toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isWhepUrl(url: string) {
  return /\/whep(?:$|[?#])/i.test(url);
}

function readWhepErrorMessage(value: string, fallback: string) {
  try {
    const payload = JSON.parse(value) as { error?: unknown; message?: unknown };
    if (typeof payload.error === "string" && payload.error.trim()) return payload.error.trim();
    if (typeof payload.message === "string" && payload.message.trim()) return payload.message.trim();
  } catch {
    // Keep plain-text WHEP errors as-is.
  }
  return value.trim() || fallback;
}

function LiveVideo({
  url,
  cameraLabel,
}: {
  url: string;
  cameraLabel: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);

    if (!isWhepUrl(url)) return undefined;

    let isCancelled = false;
    const peer = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });

    peer.ontrack = (event) => {
      const [stream] = event.streams;
      if (!isCancelled && stream && videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    };

    peer.addTransceiver("video", { direction: "recvonly" });
    peer.addTransceiver("audio", { direction: "recvonly" });

    async function waitForIceGatheringComplete() {
      if (peer.iceGatheringState === "complete") return;
      await new Promise<void>((resolve) => {
        const handleStateChange = () => {
          if (peer.iceGatheringState === "complete") {
            peer.removeEventListener("icegatheringstatechange", handleStateChange);
            resolve();
          }
        };
        peer.addEventListener("icegatheringstatechange", handleStateChange);
        window.setTimeout(() => {
          peer.removeEventListener("icegatheringstatechange", handleStateChange);
          resolve();
        }, 3500);
      });
    }

    async function startWhep() {
      try {
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        await waitForIceGatheringComplete();

        const localDescription = peer.localDescription;
        if (!localDescription?.sdp) {
          throw new Error("Could not create WebRTC offer.");
        }

        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/sdp" },
          body: localDescription.sdp,
        });

        if (!response.ok) {
          const message = await response.text().catch(() => "");
          throw new Error(readWhepErrorMessage(message, `WHEP request failed (${response.status}).`));
        }

        const answerSdp = await response.text();
        if (isCancelled) return;
        await peer.setRemoteDescription({ type: "answer", sdp: answerSdp });
      } catch (nextError) {
        if (!isCancelled) {
          setError(nextError instanceof Error ? nextError.message : "WebRTC live stream failed.");
        }
      }
    }

    void startWhep();
    const videoElement = videoRef.current;

    return () => {
      isCancelled = true;
      if (videoElement) {
        videoElement.srcObject = null;
      }
      peer.close();
    };
  }, [url]);

  if (isWhepUrl(url)) {
    return (
      <>
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          controls
          muted
          playsInline
          autoPlay
          aria-label={`${cameraLabel} live stream`}
        />
        {error ? (
          <div className="absolute inset-x-4 top-1/2 z-10 -translate-y-1/2 rounded-[16px] bg-black/65 px-4 py-3 text-center text-[12px] font-semibold text-white">
            {error}
          </div>
        ) : null}
      </>
    );
  }

  return (
    <video
      src={url}
      className="absolute inset-0 h-full w-full object-cover"
      controls
      muted
      playsInline
      autoPlay
    />
  );
}

export function CameraDetailScreen({
  config,
  palette,
  cameraId,
  runtimeCameras,
  runtimeLoading,
  runtimeError,
  selectionMode,
  selectedElementId,
  onBack,
  onOpenAlert,
  onSelectCamera,
  onAddCamera,
  onTargetGesture,
  onPickElement,
}: CameraDetailScreenProps) {
  const displayCameras = mergeRuntimeCameras(config, runtimeCameras);
  const camera =
    displayCameras.find((item) => item.id === cameraId) ?? displayCameras[0];
  const runtimeCamera = runtimeCameras.find((item) => item.slotId === camera.id);
  const liveUrl = runtimeCamera?.liveUrl ?? null;

  return (
    <div
      className="flex h-full flex-col"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-4"
        style={{ borderColor: palette.border }}
      >
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 w-10 items-center justify-center rounded-full"
          style={{ backgroundColor: palette.surface }}
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <InteractiveTarget
          elementId="camera-detail.header.title"
          label="Camera detail header title"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "camera-detail.header.title"}
          capabilities={{ chatEditable: true, actionEligible: false }}
          onGesture={onTargetGesture}
          onPickElement={onPickElement}
          className="inline-block"
        >
          <div
            className="font-bold"
            style={getSelectableTextStyle(
              config,
              "camera-detail.header.title",
              17,
              21,
              palette.text,
            )}
          >
            {camera.label}
          </div>
        </InteractiveTarget>
        <div className="h-10 w-10" />
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-5" style={{ backgroundColor: palette.bgAlt }}>
        <InteractiveTarget
          elementId="camera-detail.preview"
          label="Camera live preview"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "camera-detail.preview"}
          capabilities={{ chatEditable: true, actionEligible: true }}
          gestures={["tap", "doubleTap", "longPress", "swipeLeft", "swipeRight"]}
          onGesture={onTargetGesture}
          onPickElement={onPickElement}
          className="relative w-full overflow-hidden rounded-[24px] border shadow-[0_20px_40px_rgba(10,12,20,0.18)]"
          style={{
            aspectRatio: "4 / 3",
            borderColor: palette.border,
            backgroundColor: "#000000",
          }}
        >
          {liveUrl ? (
            <LiveVideo url={liveUrl} cameraLabel={camera.label} />
          ) : (
            <Image
              src={camera.placeholderImage}
              alt={camera.label}
              fill
              className="object-cover"
            />
          )}

          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.06)_0%,rgba(0,0,0,0.58)_100%)]" />

          <div className="absolute left-3 top-3 inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 text-[11px] font-semibold text-white">
            <span className="h-2 w-2 rounded-full bg-[#55dfff]" />
            {runtimeCamera?.online ? "LIVE" : "PREVIEW"}
          </div>
          {!liveUrl ? (
            <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 rounded-[16px] bg-black/55 px-4 py-3 text-center text-[12px] font-semibold text-white">
              {runtimeLoading
                ? "Loading live stream..."
                : runtimeError
                  ? runtimeError
                  : "Live stream unavailable"}
            </div>
          ) : null}
          <div className="absolute right-3 top-3 rounded-full bg-black/35 px-3 py-1.5 text-[11px] font-semibold text-white">
            {formatClock()}
          </div>

          <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between gap-3 bg-black/55 px-4 py-3">
            <InteractiveTarget
              elementId="camera-detail.preview.title"
              label="Camera preview title"
              selectionMode={selectionMode}
              isSelected={selectedElementId === "camera-detail.preview.title"}
              capabilities={{ chatEditable: true, actionEligible: false }}
              onGesture={() => false}
              onPickElement={onPickElement}
              className="min-w-0 flex-1"
            >
              <div
                className="truncate font-bold text-white"
                style={getSelectableTextStyle(
                  config,
                  "camera-detail.preview.title",
                  16,
                  20,
                  "#ffffff",
                )}
              >
                {camera.label}
              </div>
            </InteractiveTarget>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                if (selectionMode === "none") {
                  onOpenAlert();
                }
              }}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/18 bg-white/12 text-white transition hover:bg-white/18"
              aria-label="Open recent alert clips"
            >
              <BellRing className="h-4 w-4" />
            </button>
          </div>
        </InteractiveTarget>

        <div className="mt-4">
          <InteractiveTarget
            elementId="camera-detail.section.cameras"
            label="Cameras section label"
            selectionMode={selectionMode}
            isSelected={selectedElementId === "camera-detail.section.cameras"}
            capabilities={{ chatEditable: true, actionEligible: false }}
            onGesture={() => false}
            onPickElement={onPickElement}
            className="mb-3 inline-block"
          >
            <div
              className="font-semibold uppercase tracking-[0.14em]"
              style={{
                ...getSelectableTextStyle(
                  config,
                  "camera-detail.section.cameras",
                  11,
                  15,
                  palette.textMuted,
                ),
              }}
            >
              Cameras
            </div>
          </InteractiveTarget>
          <div className="scrollbar-thin flex gap-3 overflow-x-auto pb-2 pt-3">
            {displayCameras.map((cameraOption) => {
              const active = cameraOption.id === camera.id;

              return (
                <InteractiveTarget
                  key={cameraOption.id}
                  elementId={`camera-detail.thumbnail.${cameraOption.id}`}
                  label={`${cameraOption.label} thumbnail`}
                  selectionMode={selectionMode}
                  isSelected={
                    selectedElementId ===
                    `camera-detail.thumbnail.${cameraOption.id}`
                  }
                  capabilities={{ chatEditable: true, actionEligible: true }}
                  onGesture={onTargetGesture}
                  onPickElement={onPickElement}
                  onTapFallback={() => onSelectCamera(cameraOption.id)}
                  className="w-[112px] shrink-0 overflow-hidden rounded-[18px] border text-left shadow-[0_12px_24px_rgba(10,12,20,0.12)]"
                  style={{
                    borderColor: active ? palette.accent : palette.border,
                    backgroundColor: active ? palette.surfaceAlt : palette.surface,
                  }}
                >
                  <div className="relative h-[72px] overflow-hidden">
                    <Image
                      src={cameraOption.placeholderImage}
                      alt={cameraOption.label}
                      fill
                      className="object-cover"
                    />
                    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.02)_0%,rgba(0,0,0,0.38)_100%)]" />
                    {active ? (
                      <div
                        className="absolute left-2 top-2 rounded-full px-2 py-1 text-[10px] font-semibold text-white"
                        style={{ backgroundColor: "rgba(22,173,253,0.88)" }}
                      >
                        LIVE
                      </div>
                    ) : null}
                  </div>
                  <div className="px-3 py-2.5">
                    <InteractiveTarget
                      elementId={`camera-detail.thumbnail.${cameraOption.id}.label`}
                      label={`${cameraOption.label} label`}
                      selectionMode={selectionMode}
                      isSelected={
                        selectedElementId ===
                        `camera-detail.thumbnail.${cameraOption.id}.label`
                      }
                      capabilities={{ chatEditable: true, actionEligible: false }}
                      onGesture={() => false}
                      onPickElement={onPickElement}
                      className="block"
                    >
                      <div
                        className="truncate font-semibold"
                        style={{
                          ...getSelectableTextStyle(
                            config,
                            `camera-detail.thumbnail.${cameraOption.id}.label`,
                            13,
                            17,
                            palette.text,
                          ),
                        }}
                      >
                        {cameraOption.label}
                      </div>
                    </InteractiveTarget>
                  </div>
                </InteractiveTarget>
              );
            })}
            <button
              type="button"
              onClick={onAddCamera}
              className="flex h-[119px] w-[112px] shrink-0 flex-col items-center justify-center rounded-[18px] border border-dashed text-center shadow-[0_12px_24px_rgba(10,12,20,0.08)]"
              style={{
                borderColor: palette.accent,
                backgroundColor: palette.surface,
                color: palette.accent,
              }}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full border" style={{ borderColor: palette.accent }}>
                <Plus className="h-5 w-5" />
              </span>
              <span className="mt-3 px-2 text-[12px] font-bold leading-4">Add Camera</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
