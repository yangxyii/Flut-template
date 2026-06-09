"use client";

import type { CSSProperties, ReactNode } from "react";
import { useState } from "react";
import { Image } from "../Image";
import {
  Bot,
  CalendarDays,
  Camera,
  ChevronRight,
  CircleDollarSign,
  CreditCard,
  LogOut,
  Mic,
  Send,
  Settings2,
  UserRound,
} from "lucide-react";

import type {
  AuthUser,
  CameraId,
  GestureType,
  ModuleId,
  ModuleHeightPreset,
  ProjectRecord,
  RuntimeCamera,
  SelectableElementId,
  SelectionMode,
  TemplateConfig,
} from "@/lib/projects/types";
import {
  FLUTBOT_MODULE_OPTIONS,
  getModuleHeightPreset,
  getSelectableTextStyle,
  type FlutbotPalette,
} from "@/templates/flutbot/default-config";
import { InteractiveTarget } from "@/templates/flutbot/InteractiveTarget";
import { mergeRuntimeCameras } from "@/templates/flutbot/runtime-client";

type HomeScreenProps = {
  config: TemplateConfig;
  palette: FlutbotPalette;
  simulatorState: ProjectRecord["simulatorState"];
  authUser: AuthUser | null;
  runtimeCameras: RuntimeCamera[];
  runtimeLoading: boolean;
  runtimeError: string | null;
  selectionMode: SelectionMode;
  selectedElementId: SelectableElementId | null;
  onToggleModules: () => void;
  onOpenSettings: () => void;
  onOpenCamera: (cameraId: CameraId) => void;
  onLogout: () => void;
  onTargetGesture: (elementId: SelectableElementId, gesture: GestureType) => boolean;
  onPickElement: (elementId: SelectableElementId) => void;
};

type PreviewMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const moduleIcons: Record<ModuleId, typeof Camera> = {
  iot: Camera,
  financial: CreditCard,
  calendar: CalendarDays,
  quickPay: Send,
};

function formatClock() {
  return new Date().toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getCompactWidth(optionalCount: number) {
  if (optionalCount <= 1) return "100%";
  if (optionalCount === 2) return "calc(50% - 4px)";
  return "calc(33.333% - 6px)";
}

function cleanText(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function getUserDisplayName(authUser: AuthUser | null, fallback: string) {
  const username = cleanText(authUser?.username);
  if (username) return username;

  const emailName = cleanText(authUser?.email).split("@")[0]?.trim();
  if (emailName) return emailName;

  return fallback;
}

function getUserEmail(authUser: AuthUser | null) {
  return cleanText(authUser?.email) || "Signed in to mobile preview";
}

function getUserInitial(authUser: AuthUser | null, fallback: string) {
  const source = getUserDisplayName(authUser, fallback);
  return (source.match(/[a-z0-9]/i)?.[0] ?? "B").toUpperCase();
}

function getButtonTextColor(background: string) {
  const normalized = background.replace("#", "");
  const bigint = Number.parseInt(normalized, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  const luminance = (r * 299 + g * 587 + b * 114) / 1000;
  return luminance > 168 ? "#102038" : "#ffffff";
}

function isDarkHexColor(background: string) {
  const normalized = background.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(normalized)) return false;
  const bigint = Number.parseInt(normalized, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  const luminance = (r * 299 + g * 587 + b * 114) / 1000;
  return luminance < 96;
}

const IOT_LAYOUTS: Record<
  ModuleHeightPreset,
  {
    cardHeight: number;
    infoPaddingX: number;
    infoPaddingY: number;
    descriptionLines: number;
    stripPaddingY: number;
    stripGap: number;
  }
> = {
  compact: {
    cardHeight: 132,
    infoPaddingX: 11,
    infoPaddingY: 11,
    descriptionLines: 1,
    stripPaddingY: 10,
    stripGap: 10,
  },
  default: {
    cardHeight: 150,
    infoPaddingX: 12,
    infoPaddingY: 12,
    descriptionLines: 2,
    stripPaddingY: 12,
    stripGap: 12,
  },
  tall: {
    cardHeight: 172,
    infoPaddingX: 14,
    infoPaddingY: 14,
    descriptionLines: 3,
    stripPaddingY: 14,
    stripGap: 14,
  },
};

const OPTIONAL_LAYOUTS: Record<
  Exclude<ModuleId, "iot">,
  Record<
    ModuleHeightPreset,
    {
      compactHeight: number;
      fancyHeight: number;
      paddingX: number;
      paddingY: number;
      graphHeight?: number;
    }
  >
> = {
  financial: {
    compact: {
      compactHeight: 108,
      fancyHeight: 128,
      paddingX: 12,
      paddingY: 12,
      graphHeight: 28,
    },
    default: {
      compactHeight: 124,
      fancyHeight: 152,
      paddingX: 12,
      paddingY: 12,
      graphHeight: 48,
    },
    tall: {
      compactHeight: 142,
      fancyHeight: 176,
      paddingX: 14,
      paddingY: 14,
      graphHeight: 68,
    },
  },
  calendar: {
    compact: {
      compactHeight: 92,
      fancyHeight: 92,
      paddingX: 12,
      paddingY: 10,
    },
    default: {
      compactHeight: 104,
      fancyHeight: 104,
      paddingX: 12,
      paddingY: 12,
    },
    tall: {
      compactHeight: 120,
      fancyHeight: 120,
      paddingX: 14,
      paddingY: 14,
    },
  },
  quickPay: {
    compact: {
      compactHeight: 60,
      fancyHeight: 60,
      paddingX: 12,
      paddingY: 10,
    },
    default: {
      compactHeight: 72,
      fancyHeight: 72,
      paddingX: 14,
      paddingY: 12,
    },
    tall: {
      compactHeight: 88,
      fancyHeight: 88,
      paddingX: 14,
      paddingY: 14,
    },
  },
};

function getClampStyle(lines: number): CSSProperties {
  return {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: lines,
    overflow: "hidden",
  };
}

function ModuleDeck({
  config,
  palette,
  selectionMode,
  selectedElementId,
  onOpenCamera,
  onTargetGesture,
  onPickElement,
  runtimeCameras,
  runtimeLoading,
  runtimeError,
}: {
  config: TemplateConfig;
  palette: FlutbotPalette;
  runtimeCameras: RuntimeCamera[];
  runtimeLoading: boolean;
  runtimeError: string | null;
  selectionMode: SelectionMode;
  selectedElementId: SelectableElementId | null;
  onOpenCamera: (cameraId: CameraId) => void;
  onTargetGesture: (elementId: SelectableElementId, gesture: GestureType) => boolean;
  onPickElement: (elementId: SelectableElementId) => void;
}) {
  const optionalModules = FLUTBOT_MODULE_OPTIONS.filter(
    (moduleItem) =>
      moduleItem.id !== "iot" && config.modules.selected.includes(moduleItem.id),
  ).map((moduleItem) => moduleItem.id);
  const moduleCards = config.modules.cards;
  const displayCameras = mergeRuntimeCameras(config, runtimeCameras);
  const frontDoor =
    displayCameras.find((camera) => camera.id === "frontDoor") ?? displayCameras[0];
  const iotDescription = runtimeLoading
    ? "Loading cameras..."
    : runtimeError
      ? runtimeError
      : runtimeCameras.length > 0
        ? `${runtimeCameras.filter((camera) => camera.online).length}/${runtimeCameras.length} cameras online`
        : moduleCards.iot.description;
  const dayLetters = ["M", "T", "W", "T", "S"];
  const dayNumbers = ["23", "24", "25", "26", "27"];
  const showFancyThreeOptionalLayout = optionalModules.length === 3;
  const iotLayout = IOT_LAYOUTS[getModuleHeightPreset(config, "iot")];
  const financialLayout = OPTIONAL_LAYOUTS.financial[
    getModuleHeightPreset(config, "financial")
  ];
  const calendarLayout = OPTIONAL_LAYOUTS.calendar[
    getModuleHeightPreset(config, "calendar")
  ];
  const quickPayLayout = OPTIONAL_LAYOUTS.quickPay[
    getModuleHeightPreset(config, "quickPay")
  ];
  const fancyContainerHeight = Math.max(
    financialLayout.fancyHeight,
    calendarLayout.fancyHeight + quickPayLayout.fancyHeight + 8,
  );

  function renderTextTarget(
    elementId: SelectableElementId,
    label: string,
    children: ReactNode,
    className?: string,
  ) {
    return (
      <InteractiveTarget
        elementId={elementId}
        label={label}
        selectionMode={selectionMode}
        isSelected={selectedElementId === elementId}
        capabilities={{ chatEditable: true, actionEligible: false }}
        onGesture={() => false}
        onPickElement={onPickElement}
        className={className}
      >
        {children}
      </InteractiveTarget>
    );
  }

  function renderCompactOptionalCard(moduleId: ModuleId, optionalCount: number) {
    const Icon = moduleIcons[moduleId];
    const targetId = `home.module.${moduleId}.card` as const;

    if (moduleId === "financial") {
      return (
        <InteractiveTarget
          key={moduleId}
          elementId={targetId}
          label="Home financial card"
          selectionMode={selectionMode}
          isSelected={selectedElementId === targetId}
          capabilities={{ chatEditable: true, actionEligible: true }}
          onGesture={onTargetGesture}
          onPickElement={onPickElement}
          className="overflow-hidden rounded-[14px] border shadow-[0_12px_24px_rgba(19,22,39,0.12)]"
          style={{
            width: getCompactWidth(optionalCount),
            minHeight: `${financialLayout.compactHeight}px`,
            borderColor: palette.isDark ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.9)",
            backgroundColor: palette.isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.78)",
            padding: `${financialLayout.paddingY}px ${financialLayout.paddingX}px`,
          }}
        >
          <div className="mb-3 flex items-center gap-2">
            <Icon className="h-4 w-4" style={{ color: "#8E6DE1" }} />
            {renderTextTarget(
              "home.module.financial.eyebrow",
              "Financial eyebrow",
                <div
                  className="font-extrabold uppercase tracking-[0.14em]"
                  style={{
                    ...getSelectableTextStyle(
                      config,
                      "home.module.financial.eyebrow",
                      11,
                      15,
                      palette.isDark ? "#8284af" : "#7586a9",
                    ),
                  }}
                >
                  {moduleCards.financial.eyebrow}
              </div>,
            )}
          </div>
          {renderTextTarget(
            "home.module.financial.value",
            "Financial value",
            <div
              className="mb-2 font-extrabold"
              style={{
                ...getSelectableTextStyle(
                  config,
                  "home.module.financial.value",
                  16,
                  20,
                  palette.text,
                ),
              }}
            >
              {moduleCards.financial.value}
            </div>,
            "mb-2 block",
          )}
          <div className="flex items-center gap-2">
            <div className="rounded-full bg-[#4ac2793d] px-2 py-1 text-[10px] font-extrabold text-[#289d5b]">
              +4.2%
            </div>
            {renderTextTarget(
              "home.module.financial.changeLabel",
              "Financial change label",
              <div
                style={{
                  ...getSelectableTextStyle(
                    config,
                    "home.module.financial.changeLabel",
                    11,
                    15,
                    palette.textMuted,
                  ),
                }}
              >
                {moduleCards.financial.changeLabel}
              </div>,
            )}
          </div>
        </InteractiveTarget>
      );
    }

    if (moduleId === "calendar") {
      return (
        <InteractiveTarget
          key={moduleId}
          elementId={targetId}
          label="Home calendar card"
          selectionMode={selectionMode}
          isSelected={selectedElementId === targetId}
          capabilities={{ chatEditable: true, actionEligible: true }}
          onGesture={onTargetGesture}
          onPickElement={onPickElement}
          className="overflow-hidden rounded-[14px] border shadow-[0_12px_24px_rgba(19,22,39,0.12)]"
          style={{
            width: getCompactWidth(optionalCount),
            minHeight: `${calendarLayout.compactHeight}px`,
            borderColor: palette.isDark ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.9)",
            backgroundColor: palette.isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.78)",
            padding: `${calendarLayout.paddingY}px ${calendarLayout.paddingX}px`,
          }}
        >
          <div className="mb-3 flex items-center gap-2">
            <Icon className="h-4 w-4" style={{ color: "#F08538" }} />
            {renderTextTarget(
              "home.module.calendar.eyebrow",
              "Calendar eyebrow",
                <div
                  className="font-extrabold uppercase tracking-[0.16em]"
                  style={{
                    ...getSelectableTextStyle(
                      config,
                      "home.module.calendar.eyebrow",
                      11,
                      15,
                      palette.isDark ? "#8284af" : "#7586a9",
                    ),
                  }}
                >
                  {moduleCards.calendar.eyebrow}
              </div>,
            )}
          </div>
          <div className="mb-2 grid grid-cols-5 gap-1">
            {dayLetters.map((letter, index) => (
              <div
                key={`${letter}-${index}`}
                className="text-center text-[10px] font-bold"
                style={{ color: palette.isDark ? "#a7b5d8" : "#7c8fb1" }}
              >
                {letter}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-1">
            {dayNumbers.map((number, index) => (
              <div
                key={number}
                className="flex h-7 items-center justify-center rounded-full text-[11px] font-bold"
                style={{
                  backgroundColor:
                    index === dayNumbers.length - 1 ? "rgba(93,130,248,0.92)" : "transparent",
                  color:
                    index === dayNumbers.length - 1
                      ? "#f2f5ff"
                      : palette.isDark
                        ? "#dbe3ff"
                        : "#5f6580",
                }}
              >
                {number}
              </div>
            ))}
          </div>
        </InteractiveTarget>
      );
    }

    if (moduleId === "quickPay") {
      return (
        <InteractiveTarget
          key={moduleId}
          elementId={targetId}
          label="Home quick pay card"
          selectionMode={selectionMode}
          isSelected={selectedElementId === targetId}
          capabilities={{ chatEditable: true, actionEligible: true }}
          onGesture={onTargetGesture}
          onPickElement={onPickElement}
          className="overflow-hidden rounded-[14px] border shadow-[0_12px_24px_rgba(19,22,39,0.12)]"
          style={{
            width: getCompactWidth(optionalCount),
            minHeight: `${quickPayLayout.compactHeight}px`,
            borderColor: palette.isDark ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.9)",
            backgroundColor: palette.isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.78)",
            padding: `${quickPayLayout.paddingY}px ${quickPayLayout.paddingX}px`,
          }}
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Icon className="h-4 w-4" style={{ color: "#35C881" }} />
              {renderTextTarget(
                "home.module.quickPay.eyebrow",
                "Quick Pay eyebrow",
                <div
                  className="font-extrabold uppercase tracking-[0.16em]"
                  style={{
                    ...getSelectableTextStyle(
                      config,
                      "home.module.quickPay.eyebrow",
                      11,
                      15,
                      palette.isDark ? "#8a8fb2" : "#7586a9",
                    ),
                  }}
                >
                  {moduleCards.quickPay.eyebrow}
                </div>,
              )}
            </div>
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#35C881] shadow-[0_8px_18px_rgba(53,200,129,0.35)]">
              <Send className="h-3.5 w-3.5 text-white" />
            </div>
          </div>
          {renderTextTarget(
            "home.module.quickPay.title",
            "Quick Pay title",
            <div
              className="font-bold"
              style={{
                ...getSelectableTextStyle(
                  config,
                  "home.module.quickPay.title",
                  14,
                  18,
                  palette.text,
                ),
              }}
            >
              {moduleCards.quickPay.title}
            </div>,
          )}
        </InteractiveTarget>
      );
    }

    return null;
  }

  function renderFancyOptionalCard(moduleId: ModuleId) {
    const Icon = moduleIcons[moduleId];
    const targetId = `home.module.${moduleId}.card` as const;

    if (moduleId === "financial") {
      return (
        <InteractiveTarget
          elementId={targetId}
          label="Home financial card"
          selectionMode={selectionMode}
          isSelected={selectedElementId === targetId}
          capabilities={{ chatEditable: true, actionEligible: true }}
          onGesture={onTargetGesture}
          onPickElement={onPickElement}
          className="flex flex-col overflow-hidden rounded-[16px] border shadow-[0_14px_28px_rgba(19,22,39,0.14)]"
          style={{
            height: `${financialLayout.fancyHeight}px`,
            borderColor: palette.isDark ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.9)",
            backgroundColor: palette.isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.78)",
            padding: `${financialLayout.paddingY}px ${financialLayout.paddingX}px`,
          }}
        >
          <div className="mb-3 flex items-center gap-2">
            <Icon className="h-4 w-4" style={{ color: "#8E6DE1" }} />
            {renderTextTarget(
              "home.module.financial.eyebrow",
              "Financial eyebrow",
                <div
                  className="font-extrabold uppercase tracking-[0.12em]"
                  style={{
                    ...getSelectableTextStyle(
                      config,
                      "home.module.financial.eyebrow",
                      11,
                      15,
                      palette.isDark ? "#8284af" : "#7586a9",
                    ),
                  }}
                >
                  {moduleCards.financial.eyebrow}
              </div>,
            )}
          </div>
          {renderTextTarget(
            "home.module.financial.value",
            "Financial value",
            <div
              className="mb-3 font-extrabold leading-none"
              style={{
                ...getSelectableTextStyle(
                  config,
                  "home.module.financial.value",
                  22,
                  22,
                  palette.text,
                ),
              }}
            >
              {moduleCards.financial.value}
            </div>,
            "mb-3 block",
          )}
          <div className="mb-4 flex items-center gap-2">
            <div className="rounded-full bg-[#4ac2793d] px-2.5 py-1 text-[11px] font-extrabold text-[#289d5b]">
              +4.2%
            </div>
            {renderTextTarget(
              "home.module.financial.changeLabel",
              "Financial change label",
              <div
                style={{
                  ...getSelectableTextStyle(
                    config,
                    "home.module.financial.changeLabel",
                    12,
                    16,
                    palette.textMuted,
                  ),
                }}
              >
                {moduleCards.financial.changeLabel}
              </div>,
            )}
          </div>
          <div className="mt-auto">
            <div
              className="rounded-[12px]"
              style={{
                height: `${financialLayout.graphHeight ?? 48}px`,
                background:
                  "linear-gradient(180deg, rgba(142,109,225,0.16) 0%, rgba(142,109,225,0.02) 100%)",
              }}
            />
          </div>
        </InteractiveTarget>
      );
    }

    if (moduleId === "calendar") {
      return (
        <InteractiveTarget
          elementId={targetId}
          label="Home calendar card"
          selectionMode={selectionMode}
          isSelected={selectedElementId === targetId}
          capabilities={{ chatEditable: true, actionEligible: true }}
          onGesture={onTargetGesture}
          onPickElement={onPickElement}
          className="overflow-hidden rounded-[16px] border shadow-[0_14px_28px_rgba(19,22,39,0.14)]"
          style={{
            height: `${calendarLayout.fancyHeight}px`,
            borderColor: palette.isDark ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.9)",
            backgroundColor: palette.isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.78)",
            padding: `${calendarLayout.paddingY}px ${calendarLayout.paddingX}px`,
          }}
        >
          <div className="mb-3 flex items-center gap-2">
            <Icon className="h-4 w-4" style={{ color: "#F08538" }} />
            {renderTextTarget(
              "home.module.calendar.eyebrow",
              "Calendar eyebrow",
                <div
                  className="font-extrabold uppercase tracking-[0.2em]"
                  style={{
                    ...getSelectableTextStyle(
                      config,
                      "home.module.calendar.eyebrow",
                      12,
                      16,
                      palette.isDark ? "#8a8fb2" : "#7586a9",
                    ),
                  }}
                >
                  {moduleCards.calendar.eyebrow}
              </div>,
            )}
          </div>
          <div className="mb-2 grid grid-cols-5 gap-1">
            {dayLetters.map((letter, index) => (
              <div
                key={`${letter}-${index}`}
                className="text-center text-[10px] font-bold"
                style={{ color: palette.isDark ? "rgba(142,207,255,0.75)" : "#5a8ba8" }}
              >
                {letter}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-1">
            {dayNumbers.map((number, index) => (
              <div
                key={number}
                className="flex min-h-[34px] items-center justify-center rounded-full text-[14px] font-semibold"
                style={{
                  backgroundColor:
                    index === dayNumbers.length - 1 ? "rgba(93,130,248,0.92)" : "transparent",
                  color:
                    index === dayNumbers.length - 1
                      ? "#f2f5ff"
                      : palette.isDark
                        ? "#dbe3ff"
                        : "#5f6580",
                  fontWeight: index === dayNumbers.length - 1 ? 800 : 600,
                }}
              >
                {number}
              </div>
            ))}
          </div>
        </InteractiveTarget>
      );
    }

    if (moduleId === "quickPay") {
      return (
        <InteractiveTarget
          elementId={targetId}
          label="Home quick pay card"
          selectionMode={selectionMode}
          isSelected={selectedElementId === targetId}
          capabilities={{ chatEditable: true, actionEligible: true }}
          onGesture={onTargetGesture}
          onPickElement={onPickElement}
          className="flex items-center justify-between overflow-hidden rounded-[16px] border shadow-[0_14px_28px_rgba(19,22,39,0.14)]"
          style={{
            height: `${quickPayLayout.fancyHeight}px`,
            borderColor: palette.isDark ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.9)",
            backgroundColor: palette.isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.78)",
            padding: `${quickPayLayout.paddingY}px ${quickPayLayout.paddingX}px`,
          }}
        >
          <div className="flex-1">
            <div className="mb-1 flex items-center gap-2">
              <Icon className="h-4 w-4" style={{ color: "#35C881" }} />
              {renderTextTarget(
                "home.module.quickPay.eyebrow",
                "Quick Pay eyebrow",
                <div
                  className="font-extrabold uppercase tracking-[0.18em]"
                  style={{
                    ...getSelectableTextStyle(
                      config,
                      "home.module.quickPay.eyebrow",
                      12,
                      16,
                      palette.isDark ? "#8a8fb2" : "#7586a9",
                    ),
                  }}
                >
                  {moduleCards.quickPay.eyebrow}
                </div>,
              )}
            </div>
            {renderTextTarget(
              "home.module.quickPay.title",
              "Quick Pay title",
              <div
              className="font-bold leading-none"
              style={{
                  ...getSelectableTextStyle(
                    config,
                    "home.module.quickPay.title",
                    17,
                    17,
                    palette.text,
                  ),
                }}
              >
                {moduleCards.quickPay.title}
              </div>,
            )}
          </div>
          <div className="ml-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#35C881] shadow-[0_8px_18px_rgba(53,200,129,0.35)]">
            <Send className="h-4 w-4 text-white" />
          </div>
        </InteractiveTarget>
      );
    }

    return null;
  }

  return (
    <div className="px-3 pb-3">
      <div
        className="rounded-[18px] p-2"
        style={{ backgroundColor: palette.isDark ? "transparent" : "#edeef7" }}
      >
        <div
          className="overflow-hidden rounded-[16px]"
          style={{
            background: `linear-gradient(135deg, ${
              palette.isDark ? "rgba(56,65,102,0.82)" : "rgba(255,255,255,0.82)"
            } 0%, ${palette.isDark ? "rgba(35,42,71,0.74)" : "rgba(248,249,255,0.72)"} 100%)`,
          }}
        >
          <div className="p-2">
            <div className="mb-2 grid grid-cols-[1.04fr_0.96fr] gap-2">
              <InteractiveTarget
                elementId="home.module.iot.card"
                label="Home IOT card"
                selectionMode={selectionMode}
                isSelected={selectedElementId === "home.module.iot.card"}
                capabilities={{ chatEditable: true, actionEligible: true }}
                onGesture={onTargetGesture}
                onPickElement={onPickElement}
                onTapFallback={() => onOpenCamera(frontDoor.id)}
                className="relative overflow-hidden rounded-[14px] text-left shadow-[0_12px_24px_rgba(19,22,39,0.18)]"
                style={{
                  height: `${iotLayout.cardHeight}px`,
                  border: `1.5px solid ${
                    palette.isDark ? "rgba(133,150,214,0.34)" : "rgba(255,255,255,0.88)"
                  }`,
                  backgroundColor: palette.isDark ? "rgba(28,35,58,0.96)" : palette.bgAlt,
                }}
              >
                <Image
                  src={frontDoor.placeholderImage}
                  alt={frontDoor.label}
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.08)_0%,rgba(0,0,0,0.62)_100%)]" />

                <div className="absolute left-2 top-2 inline-flex items-center gap-2 rounded-full bg-black/45 px-2 py-1 text-[10px] font-semibold text-white">
                  <span className="h-2 w-2 rounded-full bg-[#55dfff]" />
                  PREVIEW
                </div>
                <div className="absolute right-2 top-2 rounded-full bg-black/35 px-2 py-1 text-[10px] font-semibold text-white">
                  {formatClock()}
                </div>
                <div className="absolute bottom-0 left-0 right-0 bg-black/55 px-3 py-2">
                  <div className="text-[11px] font-bold uppercase tracking-[0.03em] text-white">
                    {frontDoor.label}
                  </div>
                </div>
              </InteractiveTarget>

              <InteractiveTarget
                elementId="home.module.iot.card"
                label="Home IOT card"
                selectionMode={selectionMode}
                isSelected={selectedElementId === "home.module.iot.card"}
                capabilities={{ chatEditable: true, actionEligible: true }}
                onGesture={onTargetGesture}
                onPickElement={onPickElement}
                onTapFallback={() => onOpenCamera(frontDoor.id)}
                className="flex flex-col justify-between overflow-hidden rounded-[12px] border shadow-[0_12px_24px_rgba(19,22,39,0.16)]"
                style={{
                  height: `${iotLayout.cardHeight}px`,
                  padding: `${iotLayout.infoPaddingY}px ${iotLayout.infoPaddingX}px`,
                  borderColor: palette.isDark ? "rgba(133,150,214,0.3)" : "rgba(255,255,255,0.88)",
                  backgroundColor: palette.isDark ? "rgba(41,48,76,0.72)" : "rgba(250,252,255,0.72)",
                }}
              >
                <div>
                  <div className="mb-2 flex items-center gap-1.5">
                    <Camera
                      className="h-3.5 w-3.5"
                      style={{ color: palette.isDark ? "#7DA9FF" : palette.accent }}
                    />
                    {renderTextTarget(
                      "home.module.iot.eyebrow",
                      "IOT eyebrow",
                      <div
                        className="font-extrabold uppercase tracking-[0.16em]"
                        style={{
                          ...getSelectableTextStyle(
                            config,
                            "home.module.iot.eyebrow",
                            10,
                            14,
                            palette.isDark ? "#B8C2E8" : "#8792b6",
                          ),
                        }}
                      >
                        {moduleCards.iot.eyebrow}
                      </div>,
                    )}
                  </div>
                  {renderTextTarget(
                    "home.module.iot.title",
                    "IOT title",
                      <div
                        className="font-extrabold"
                        style={{
                        ...getSelectableTextStyle(
                          config,
                          "home.module.iot.title",
                          14,
                          18,
                          palette.text,
                        ),
                      }}
                    >
                      {moduleCards.iot.title}
                    </div>,
                  )}
                  {renderTextTarget(
                    "home.module.iot.description",
                    "IOT description",
                      <div
                        className="mt-2 max-w-[120px]"
                        style={{
                        ...getSelectableTextStyle(
                          config,
                          "home.module.iot.description",
                          11,
                          15,
                          palette.textSecondary,
                        ),
                        ...getClampStyle(iotLayout.descriptionLines),
                      }}
                    >
                      {iotDescription}
                    </div>,
                    "mt-2 block max-w-[120px]",
                  )}
                </div>
                {renderTextTarget(
                  "home.module.iot.cta",
                  "IOT CTA",
                  <span
                    className="self-start font-bold leading-none"
                    style={{
                      ...getSelectableTextStyle(
                        config,
                        "home.module.iot.cta",
                        12,
                        16,
                        palette.isDark ? "#66A8FF" : palette.accent,
                      ),
                    }}
                  >
                    {moduleCards.iot.cta}
                  </span>,
                  "self-start",
                )}
              </InteractiveTarget>
            </div>

            <div
              className="flex items-center rounded-[16px] border px-3 shadow-[0_10px_20px_rgba(19,22,39,0.12)]"
              style={{
                gap: `${iotLayout.stripGap}px`,
                paddingTop: `${iotLayout.stripPaddingY}px`,
                paddingBottom: `${iotLayout.stripPaddingY}px`,
                borderColor: palette.isDark ? "rgba(133,150,214,0.28)" : "rgba(255,255,255,0.88)",
                backgroundColor: palette.isDark ? "rgba(38,45,71,0.62)" : "rgba(250,252,255,0.9)",
              }}
            >
              <div className="inline-flex items-center gap-2 pr-1">
                <CircleDollarSign className="h-4 w-4" style={{ color: "#f0c24c" }} />
                <div
                  className="text-[11px] font-extrabold uppercase tracking-[0.15em]"
                  style={{ color: palette.isDark ? "#C0CAEE" : "#8091b8" }}
                >
                  LIGHTS
                </div>
              </div>
              <div className="flex items-center gap-[7px]">
                {["#f7b500", "#f0b15b", "#e39ac8", "#b6c2d6", "#a8c5e9"].map((color) => (
                  <span
                    key={color}
                    className="h-[11px] w-[11px] rounded-full"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
              <div
                className="ml-auto h-[6px] flex-1 overflow-hidden rounded-full"
                style={{
                  backgroundColor: palette.isDark
                    ? "rgba(200,212,255,0.24)"
                    : "rgba(120,150,190,0.25)",
                }}
              >
                <div className="h-full w-[70%] rounded-full bg-[#f0c24c]" />
              </div>
            </div>
          </div>

          {optionalModules.length > 0 ? (
            <div className="px-2 pb-2">
              {showFancyThreeOptionalLayout ? (
                <div
                  className="grid grid-cols-[1.08fr_1fr] gap-2"
                  style={{ height: `${fancyContainerHeight}px` }}
                >
                  <div>{renderFancyOptionalCard("financial")}</div>
                  <div className="flex flex-col gap-2">
                    {renderFancyOptionalCard("calendar")}
                    {renderFancyOptionalCard("quickPay")}
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {optionalModules.map((moduleId) =>
                    renderCompactOptionalCard(moduleId, optionalModules.length),
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function HomeScreen({
  config,
  palette,
  simulatorState,
  authUser,
  runtimeCameras,
  runtimeLoading,
  runtimeError,
  selectionMode,
  selectedElementId,
  onToggleModules,
  onOpenSettings,
  onOpenCamera,
  onLogout,
  onTargetGesture,
  onPickElement,
}: HomeScreenProps) {
  const [composerValue, setComposerValue] = useState("");
  const [previewMessages, setPreviewMessages] = useState<PreviewMessage[]>([]);
  const [panelVisible, setPanelVisible] = useState(false);
  const userDisplayName = getUserDisplayName(authUser, config.appMeta.assistantName);
  const userEmail = getUserEmail(authUser);
  const userInitial = getUserInitial(authUser, config.appMeta.assistantName);
  const micButtonBackground =
    !palette.isDark && isDarkHexColor(config.home.micButtonBackground)
      ? palette.surfaceAlt
      : config.home.micButtonBackground;

  function handleSendPreviewMessage() {
    const trimmed = composerValue.trim();
    if (!trimmed) return;

    const userMessage: PreviewMessage = {
      id: `user_${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    const assistantMessage: PreviewMessage = {
      id: `assistant_${Date.now()}`,
      role: "assistant",
      content: `${config.appMeta.assistantName} is ready. Open the logo for modules or the top-right menu for settings.`,
    };

    setPreviewMessages((current) => [...current, userMessage, assistantMessage]);
    setComposerValue("");
  }

  return (
    <div
      className="flex h-full flex-col overflow-hidden"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-4"
        style={{
          borderColor: palette.isDark ? palette.border : "#d6dae8",
          backgroundColor: palette.isDark ? palette.bg : "#edeef7",
        }}
      >
        <InteractiveTarget
          elementId="home.logo"
          label="Home logo and app name"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "home.logo"}
          capabilities={{ chatEditable: true, actionEligible: true }}
          onGesture={onTargetGesture}
          onPickElement={onPickElement}
          onTapFallback={onToggleModules}
          className="inline-block text-left align-middle"
        >
          <div className="inline-flex items-center gap-3 whitespace-nowrap">
            <div
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border"
              style={{
                borderColor: palette.borderAlt,
                backgroundColor: palette.surface,
              }}
            >
              <Image
                src="/flutbot/logo.png"
                alt="bot"
                width={24}
                height={24}
                className="h-6 w-6 object-contain"
              />
            </div>
            <div
              className="shrink-0 font-bold"
              style={{
                ...getSelectableTextStyle(
                  config,
                  "home.logo",
                  18,
                  22,
                  palette.accent,
                ),
              }}
            >
              {config.appMeta.name}
            </div>
          </div>
        </InteractiveTarget>

        <button
          type="button"
          onClick={() => setPanelVisible((open) => !open)}
          className="flex h-9 w-9 items-center justify-center rounded-full border"
          style={{
            borderColor: palette.isDark ? "rgba(133,150,214,0.34)" : "rgba(255,255,255,0.88)",
            backgroundColor: palette.isDark ? palette.accent : "rgba(255,255,255,0.72)",
            color: palette.isDark ? "#0a1a2e" : "#6e739b",
          }}
        >
          <span className="text-[16px] font-extrabold">
            {userInitial}
          </span>
        </button>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <div
          className="absolute inset-x-0 top-0 z-10 transition-[transform,opacity] duration-300"
          style={{
            opacity: simulatorState.modulesExpanded ? 1 : 0,
            transform: simulatorState.modulesExpanded
              ? "translateY(0)"
              : "translateY(-16px)",
            pointerEvents: simulatorState.modulesExpanded ? "auto" : "none",
          }}
        >
          <ModuleDeck
            config={config}
            palette={palette}
            selectionMode={selectionMode}
            selectedElementId={selectedElementId}
            runtimeCameras={runtimeCameras}
            runtimeLoading={runtimeLoading}
            runtimeError={runtimeError}
            onOpenCamera={onOpenCamera}
            onTargetGesture={onTargetGesture}
            onPickElement={onPickElement}
          />
        </div>

        <div className="flex h-full flex-col">
          <div
            className="flex-1 overflow-y-auto px-4 py-5 scrollbar-thin"
            style={{ backgroundColor: palette.bg }}
          >
            {previewMessages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 pt-20 text-center">
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-full"
                  style={{ backgroundColor: palette.accent }}
                >
                  <Bot className="h-7 w-7 text-white" />
                </div>
                <InteractiveTarget
                  elementId="home.hero.title"
                  label="Home hero title"
                  selectionMode={selectionMode}
                  isSelected={selectedElementId === "home.hero.title"}
                  capabilities={{ chatEditable: true, actionEligible: false }}
                  onGesture={onTargetGesture}
                  onPickElement={onPickElement}
                  className="inline-block"
                >
                  <div
                    className="font-bold"
                    style={getSelectableTextStyle(
                      config,
                      "home.hero.title",
                      20,
                      24,
                      palette.text,
                    )}
                  >
                    Hi, I&apos;m {config.appMeta.assistantName}
                  </div>
                </InteractiveTarget>
                <InteractiveTarget
                  elementId="home.hero.greeting"
                  label="Home greeting"
                  selectionMode={selectionMode}
                  isSelected={selectedElementId === "home.hero.greeting"}
                  capabilities={{ chatEditable: true, actionEligible: false }}
                  onGesture={onTargetGesture}
                  onPickElement={onPickElement}
                  className="block max-w-[280px]"
                >
                  <div
                    style={{
                      ...getSelectableTextStyle(
                        config,
                        "home.hero.greeting",
                        14,
                        22,
                        palette.textMuted,
                      ),
                    }}
                  >
                    {config.home.greeting}
                  </div>
                </InteractiveTarget>
              </div>
            ) : (
              <div className="space-y-4 pb-10 pt-2">
                {previewMessages.map((message) =>
                  message.role === "user" ? (
                    <div key={message.id} className="flex justify-end">
                      <div
                        className="max-w-[82%] rounded-[18px] px-4 py-3 text-[15px] leading-6"
                        style={{
                          backgroundColor: "#64c9ff",
                          color: "#0a1a2e",
                          borderBottomRightRadius: "4px",
                        }}
                      >
                        {message.content}
                      </div>
                    </div>
                  ) : (
                    <div key={message.id} className="flex items-start gap-3">
                      <div
                        className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: palette.accent }}
                      >
                        <Bot className="h-4 w-4 text-white" />
                      </div>
                      <div
                        className="max-w-[84%] rounded-[18px] px-4 py-3 text-[15px] leading-6"
                        style={{
                          backgroundColor: palette.isDark ? "#36334f" : "#adc4f5",
                          color: palette.text,
                          borderBottomLeftRadius: "4px",
                        }}
                      >
                        {message.content}
                      </div>
                    </div>
                  ),
                )}
              </div>
            )}
          </div>

          <div
            className="px-3 pb-3 pt-2"
            style={{ backgroundColor: palette.bg }}
          >
            <InteractiveTarget
              elementId="home.composer.placeholder"
              label="Home composer placeholder"
              selectionMode={selectionMode}
              isSelected={selectedElementId === "home.composer.placeholder"}
              capabilities={{ chatEditable: true, actionEligible: false }}
              onGesture={onTargetGesture}
              onPickElement={onPickElement}
              className="block"
            >
              <div
                className="flex items-center gap-2 rounded-full border px-3 py-2"
                style={{
                  borderColor: palette.borderAlt,
                  backgroundColor: palette.surface,
                  boxShadow: `0 12px 24px ${palette.accentSoft}`,
                }}
              >
                <input
                  value={composerValue}
                  onChange={(event) => setComposerValue(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleSendPreviewMessage();
                    }
                  }}
                  placeholder={config.home.inputPlaceholder}
                  className="min-w-0 flex-1 border-0 bg-transparent px-2 py-2 outline-none placeholder:text-current"
                  style={{
                    ...getSelectableTextStyle(
                      config,
                      "home.composer.placeholder",
                      18,
                      24,
                      palette.textSecondary,
                    ),
                  }}
                />

                <InteractiveTarget
                  elementId="home.composer.micButton"
                  label="Home microphone button"
                  selectionMode={selectionMode}
                  isSelected={selectedElementId === "home.composer.micButton"}
                  capabilities={{ chatEditable: true, actionEligible: false }}
                  onGesture={() => false}
                  onPickElement={onPickElement}
                  className="flex h-[42px] w-[42px] items-center justify-center rounded-full border"
                  style={{
                    borderColor: micButtonBackground,
                    backgroundColor: micButtonBackground,
                    color: getButtonTextColor(micButtonBackground),
                  }}
                >
                  <div className="flex h-full w-full items-center justify-center">
                    <Mic className="h-4 w-4" />
                  </div>
                </InteractiveTarget>

                <InteractiveTarget
                  elementId="home.composer.sendButton"
                  label="Home send button"
                  selectionMode={selectionMode}
                  isSelected={selectedElementId === "home.composer.sendButton"}
                  capabilities={{ chatEditable: true, actionEligible: false }}
                  onGesture={() => false}
                  onPickElement={onPickElement}
                  className="flex h-[42px] w-[42px] items-center justify-center rounded-full"
                  onTapFallback={handleSendPreviewMessage}
                  style={{
                    backgroundColor: config.home.sendButtonBackground,
                    color: getButtonTextColor(config.home.sendButtonBackground),
                  }}
                >
                  <div className="flex h-full w-full items-center justify-center">
                    <Send className="h-4 w-4" />
                  </div>
                </InteractiveTarget>
              </div>
            </InteractiveTarget>
          </div>
        </div>

        {panelVisible ? (
          <div className="absolute inset-0 z-20 flex">
            <button
              type="button"
              className="flex-1 bg-black/45"
              onClick={() => setPanelVisible(false)}
            />
            <div
              className="h-full w-[78%] max-w-[286px] border-l px-0 py-6 shadow-2xl"
              style={{
                backgroundColor: palette.surfaceAlt,
                borderColor: palette.border,
              }}
            >
              <div className="px-6 pb-6 text-center">
                <div
                  className="mx-auto mb-3 flex h-[68px] w-[68px] items-center justify-center rounded-full border-2"
                  style={{
                    borderColor: palette.accent,
                    backgroundColor: palette.surface,
                    color: palette.accent,
                  }}
                >
                  <span className="text-[28px] font-bold">
                    {userInitial}
                  </span>
                </div>
                <div className="truncate text-[16px] font-bold">{userDisplayName}</div>
                <div className="mt-1 text-[12px]" style={{ color: palette.textMuted }}>
                  {userEmail}
                </div>
              </div>

              <div
                className="mx-6 mb-2 border-t"
                style={{ borderColor: palette.border }}
              />

              {[
                {
                  key: "profile",
                  label: "Profile",
                  icon: UserRound,
                  onClick: () => setPanelVisible(false),
                },
                {
                  key: "settings",
                  label: "Settings",
                  icon: Settings2,
                  onClick: () => {
                    setPanelVisible(false);
                    onOpenSettings();
                  },
                },
                {
                  key: "usage",
                  label: "Usage",
                  icon: CircleDollarSign,
                  onClick: () => setPanelVisible(false),
                },
                {
                  key: "logout",
                  label: "Log Out",
                  icon: LogOut,
                  danger: true,
                  onClick: () => {
                    setPanelVisible(false);
                    onLogout();
                  },
                },
              ].map((item) => {
                const Icon = item.icon;

                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={item.onClick}
                    className="flex w-full items-center gap-3 px-6 py-4 text-left"
                    style={{
                      color: item.danger ? "#ff6b6b" : palette.text,
                    }}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                    <span className="flex-1 text-[14px] font-medium">{item.label}</span>
                    <ChevronRight
                      className="h-[14px] w-[14px]"
                      style={{ color: item.danger ? "#ff6b6b" : palette.textMuted }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
