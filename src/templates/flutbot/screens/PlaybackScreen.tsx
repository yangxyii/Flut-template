import { Image } from "../Image";
import {
  ArrowLeft,
  BellRing,
  ChevronsRight,
  Download,
  Expand,
  Trash2,
  Volume2,
} from "lucide-react";

import type {
  CameraId,
  RuntimeAlert,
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
import { formatRuntimeTime, mergeRuntimeCameras } from "@/templates/flutbot/runtime-client";

type AlertScreenProps = {
  config: TemplateConfig;
  palette: FlutbotPalette;
  cameraId: CameraId | null;
  runtimeCameras: RuntimeCamera[];
  runtimeAlerts: RuntimeAlert[];
  runtimeLoading: boolean;
  runtimeError: string | null;
  selectionMode: SelectionMode;
  selectedElementId: SelectableElementId | null;
  onBack: () => void;
  onPickElement: (elementId: SelectableElementId) => void;
};

const ALERT_MARKERS = [
  { label: "08:15", summary: "Person detected near front walk", level: "Medium" },
  { label: "11:42", summary: "Package delivered at the entry", level: "High" },
  { label: "14:28", summary: "Driveway movement detected", level: "Low" },
];

const TIMELINE_SEGMENTS = [
  { width: "14%", color: "#f97316" },
  { width: "5%", color: "#facc15" },
  { width: "4%", color: "#fb7185" },
  { width: "9%", color: "#16adfd" },
  { width: "12%", color: "#fbbf24" },
  { width: "4%", color: "#f97316" },
  { width: "7%", color: "#facc15" },
  { width: "11%", color: "#fbbf24" },
];

export function AlertScreen({
  config,
  palette,
  cameraId,
  runtimeCameras,
  runtimeAlerts,
  runtimeLoading,
  runtimeError,
  selectionMode,
  selectedElementId,
  onBack,
  onPickElement,
}: AlertScreenProps) {
  const displayCameras = mergeRuntimeCameras(config, runtimeCameras);
  const camera =
    displayCameras.find((item) => item.id === cameraId) ?? displayCameras[0];
  const clipCameras = [
    camera,
    ...displayCameras.filter((item) => item.id !== camera.id).slice(0, 3),
  ];
  const alertItems = runtimeAlerts.length
    ? runtimeAlerts.map((alert) => ({
        label: formatRuntimeTime(alert.createdAt) || "Recent",
        summary: alert.summary,
        level: alert.cameraLabel ?? alert.title,
        thumbnailUrl: alert.thumbnailUrl,
        clipUrl: alert.clipUrl,
      }))
    : ALERT_MARKERS.map((marker) => ({ ...marker, thumbnailUrl: null, clipUrl: null }));
  const activeAlert = alertItems[0];
  const playerSurface = palette.isDark ? "#202631" : "#f7f9fe";
  const playerChrome = palette.isDark ? "#1f2530" : "#eef2f8";
  const playerBorder = palette.isDark ? "rgba(255,255,255,0.08)" : "#d9e0ec";
  const playerTimeline = palette.isDark ? "#313744" : "#dde4ef";
  const playerText = palette.isDark ? "#ffffff" : "#1f2c3f";
  const playerTextMuted = palette.isDark ? "#8d96a8" : "#7b88a4";
  const clipSurface = palette.isDark ? "#2a303b" : "#ffffff";
  const clipBorder = palette.isDark ? "rgba(255,255,255,0.12)" : "#d9e0ec";
  const clipText = palette.isDark ? "#c9d1e1" : "#5b677f";
  const activeClipBorder = palette.isDark ? "#f4e3b0" : "#c8dffc";
  const activeClipRing = palette.isDark
    ? "0 0 0 2px rgba(244,227,176,0.18)"
    : "0 0 0 2px rgba(22,173,253,0.12)";

  return (
    <div
      className="flex h-full flex-col overflow-y-auto scrollbar-thin"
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
          elementId="alert.pageTitle"
          label="Alert page title"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "alert.pageTitle"}
          capabilities={{ chatEditable: true, actionEligible: false }}
          onGesture={() => false}
          onPickElement={onPickElement}
          className="inline-block"
        >
          <div
            className="text-[17px] font-bold"
            style={getSelectableTextStyle(
              config,
              "alert.pageTitle",
              17,
              22,
              palette.text,
            )}
          >
            Recent Alerts
          </div>
        </InteractiveTarget>
        <div className="h-10 w-10" />
      </div>

      <div className="flex-1 px-4 pb-6 pt-5">
        <div
          className="overflow-hidden rounded-[24px] border shadow-[0_20px_40px_rgba(10,12,20,0.12)]"
          style={{
            borderColor: palette.border,
            backgroundColor: playerChrome,
          }}
        >
          <div className="relative aspect-[4/3] overflow-hidden">
            {activeAlert?.clipUrl ? (
              <video
                src={activeAlert.clipUrl}
                className="absolute inset-0 h-full w-full object-cover"
                controls
                muted
                playsInline
              />
            ) : (
              <Image
                src={activeAlert?.thumbnailUrl ?? camera.placeholderImage}
                alt={camera.label}
                fill
                className="object-cover"
              />
            )}
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,10,18,0.08)_0%,rgba(8,10,18,0.52)_100%)]" />
            <InteractiveTarget
              elementId="alert.preview.cameraTag"
              label="Alert preview camera tag"
              selectionMode={selectionMode}
              isSelected={selectedElementId === "alert.preview.cameraTag"}
              capabilities={{ chatEditable: true, actionEligible: false }}
              onGesture={() => false}
              onPickElement={onPickElement}
              className="absolute left-4 top-4 inline-block"
            >
              <div
                className="rounded-full bg-black/45 px-3 py-1.5 font-semibold text-white"
                style={getSelectableTextStyle(
                  config,
                  "alert.preview.cameraTag",
                  11,
                  16,
                  "#ffffff",
                  "sm",
                )}
              >
                {camera.label}
              </div>
            </InteractiveTarget>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between px-4 pb-5">
              <InteractiveTarget
                elementId="alert.preview.statusTag"
                label="Alert preview status tag"
                selectionMode={selectionMode}
                isSelected={selectedElementId === "alert.preview.statusTag"}
                capabilities={{ chatEditable: true, actionEligible: false }}
                onGesture={() => false}
                onPickElement={onPickElement}
                className="inline-block"
              >
                <div className="inline-flex items-center gap-1.5 rounded-full bg-black/42 px-3 py-1.5 text-white">
                  <BellRing className="h-3.5 w-3.5" />
                  <span
                    className="font-semibold"
                    style={getSelectableTextStyle(
                      config,
                      "alert.preview.statusTag",
                      11,
                      16,
                      "#ffffff",
                      "sm",
                    )}
                  >
                    Alert
                  </span>
                </div>
              </InteractiveTarget>
              <InteractiveTarget
                elementId="alert.preview.liveBadge"
                label="Alert preview live badge"
                selectionMode={selectionMode}
                isSelected={selectedElementId === "alert.preview.liveBadge"}
                capabilities={{ chatEditable: true, actionEligible: false }}
                onGesture={() => false}
                onPickElement={onPickElement}
                className="inline-block"
              >
                <div className="inline-flex items-center gap-1 rounded-full bg-[#ff5c5c]/90 px-2.5 py-1 text-white">
                  <span
                    className="font-bold uppercase tracking-[0.12em]"
                    style={getSelectableTextStyle(
                      config,
                      "alert.preview.liveBadge",
                      10,
                      14,
                      "#ffffff",
                      "xs",
                    )}
                  >
                    Live
                  </span>
                </div>
              </InteractiveTarget>
            </div>
          </div>

          <div
            className="border-t px-3.5 pb-3 pt-2.5"
            style={{
              borderColor: playerBorder,
              backgroundColor: playerSurface,
            }}
          >
            <div className="flex items-center justify-between" style={{ color: playerText }}>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                  <ChevronsRight className="h-4 w-4" />
                  x1
                </div>
                <Volume2
                  className="h-3.5 w-3.5"
                  style={{ color: palette.isDark ? "rgba(255,255,255,0.9)" : playerTextMuted }}
                />
              </div>

              <InteractiveTarget
                elementId="alert.controls.timestamp"
                label="Alert timeline timestamp"
                selectionMode={selectionMode}
                isSelected={selectedElementId === "alert.controls.timestamp"}
                capabilities={{ chatEditable: true, actionEligible: false }}
                onGesture={() => false}
                onPickElement={onPickElement}
                className="inline-block"
              >
                <div
                  className="font-semibold tracking-[0.02em]"
                  style={getSelectableTextStyle(
                    config,
                    "alert.controls.timestamp",
                    12,
                    16,
                    palette.isDark ? "rgba(255,255,255,0.95)" : playerText,
                    "sm",
                  )}
                >
                  {activeAlert?.label || "No clips yet"}
                </div>
              </InteractiveTarget>

              <div
                className="flex items-center gap-2.5"
                style={{ color: palette.isDark ? "rgba(255,255,255,0.9)" : playerTextMuted }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <Download className="h-3.5 w-3.5" />
                <Expand className="h-3.5 w-3.5" />
              </div>
            </div>

            <div className="relative mt-3">
              <div
                className="h-4 overflow-hidden rounded-sm"
                style={{ backgroundColor: playerTimeline }}
              >
                <div className="flex h-full items-center gap-1 px-[18%]">
                  {TIMELINE_SEGMENTS.map((segment, index) => (
                    <span
                      key={`${segment.color}-${index}`}
                      className="block h-full rounded-[2px]"
                      style={{
                        width: segment.width,
                        backgroundColor: segment.color,
                      }}
                    />
                  ))}
                </div>
                <div
                  className="absolute top-[-4px] h-[34px] w-[3px] rounded-full bg-[#16adfd]"
                  style={{ left: "58%" }}
                />
              </div>

              <div
                className="mt-2.5 flex items-center justify-between px-1 text-[10px] font-semibold"
                style={{ color: playerTextMuted }}
              >
                <span>10:00 PM</span>
                <span>10:15 PM</span>
                <span>10:30 PM</span>
                <span>10:45 PM</span>
                <span>11:00 PM</span>
              </div>

              <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
                {clipCameras.map((clipCamera, index) => {
                  const marker = alertItems[index % alertItems.length];
                  const isActive = index === 1;

                  return (
                    <div
                      key={`${clipCamera.id}-${index}`}
                      className="w-[108px] shrink-0 overflow-hidden rounded-[10px] border"
                      style={{
                        borderColor: isActive ? activeClipBorder : clipBorder,
                        backgroundColor: clipSurface,
                        boxShadow: isActive ? activeClipRing : "none",
                      }}
                    >
                      <div className="relative h-[58px] overflow-hidden">
                        <Image
                          src={marker?.thumbnailUrl ?? clipCamera.placeholderImage}
                          alt={clipCamera.label}
                          fill
                          className="object-cover"
                        />
                        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.02)_0%,rgba(0,0,0,0.38)_100%)]" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {runtimeLoading ? (
            <div className="rounded-[18px] border px-4 py-3 text-[13px]" style={{ borderColor: palette.border, backgroundColor: palette.surface, color: palette.textMuted }}>
              Loading clips...
            </div>
          ) : runtimeError ? (
            <div className="rounded-[18px] border px-4 py-3 text-[13px]" style={{ borderColor: palette.border, backgroundColor: palette.surface, color: palette.textMuted }}>
              {runtimeError}
            </div>
          ) : null}
          {alertItems.map((marker) => (
            <div
              key={marker.label}
              className="flex items-center gap-3 rounded-[18px] border px-4 py-3"
              style={{
                borderColor: palette.border,
                backgroundColor: palette.surface,
              }}
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                style={{ backgroundColor: palette.accentSoft, color: palette.accent }}
              >
                <BellRing className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-semibold">
                  {marker.summary}
                </div>
                <div className="mt-1 text-[12px]" style={{ color: palette.textMuted }}>
                  {marker.label} · {marker.level}
                </div>
              </div>
              <button
                type="button"
                className="rounded-full px-3 py-1.5 text-[12px] font-semibold"
                style={{
                  backgroundColor: palette.accentSoft,
                  color: palette.accent,
                }}
              >
                {marker.clipUrl ? "Play clip" : "View clip"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
