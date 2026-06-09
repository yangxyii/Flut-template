import type { CSSProperties } from "react";

import {
  CAMERA_ORDER,
  type FontSizeToken,
  MODULE_ORDER,
  type CameraId,
  type ModuleHeightPreset,
  type ModuleId,
  type TemplateConfig,
} from "@/lib/projects/types";

export type FlutbotModuleDefinition = {
  id: ModuleId;
  title: string;
  subtitle: string;
  description: string;
  required?: boolean;
};

export type FlutbotPalette = {
  bg: string;
  bgAlt: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  borderAlt: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  isDark: boolean;
};

const CAMERA_LABELS: Record<CameraId, string> = {
  frontDoor: "Front Door",
  backDoor: "Back Door",
  garage: "Garage",
  driveway: "Driveway",
  livingRoom: "Living Room",
  backyard: "Backyard",
};

const CAMERA_IMAGES: Record<CameraId, string> = {
  frontDoor: "/flutbot/cameras/front-door.png",
  backDoor: "/flutbot/cameras/back-door.png",
  garage: "/flutbot/cameras/garage.png",
  driveway: "/flutbot/cameras/driveway.png",
  livingRoom: "/flutbot/cameras/living-room.png",
  backyard: "/flutbot/cameras/backyard.png",
};

export const FLUTBOT_MODULE_OPTIONS: FlutbotModuleDefinition[] = [
  {
    id: "iot",
    title: "Smart Environments (IOT)",
    subtitle: "Live cameras and controls",
    description: "Security and home environment module.",
    required: true,
  },
  {
    id: "financial",
    title: "Portfolio",
    subtitle: "Investments and trends",
    description: "Market movement and portfolio highlights.",
  },
  {
    id: "calendar",
    title: "Weekend Prep",
    subtitle: "Upcoming events",
    description: "Calendar highlights and scheduling context.",
  },
  {
    id: "quickPay",
    title: "Quick Pay",
    subtitle: "Fast transfer actions",
    description: "Shortcut actions for common payments.",
  },
];

export const FLUTBOT_CAMERA_PLACEHOLDER_OPTIONS = CAMERA_ORDER.map((cameraId) => ({
  id: cameraId,
  label: CAMERA_LABELS[cameraId],
  image: CAMERA_IMAGES[cameraId],
}));

export const FONT_SIZE_TOKEN_ORDER: FontSizeToken[] = [
  "xs",
  "sm",
  "base",
  "lg",
  "xl",
];

export const MODULE_HEIGHT_PRESET_ORDER: ModuleHeightPreset[] = [
  "compact",
  "default",
  "tall",
];

const FONT_SIZE_OFFSET: Record<FontSizeToken, number> = {
  xs: -4,
  sm: -2,
  base: 0,
  lg: 2,
  xl: 4,
};

const LINE_HEIGHT_OFFSET: Record<FontSizeToken, number> = {
  xs: -4,
  sm: -2,
  base: 0,
  lg: 3,
  xl: 6,
};

export function createDefaultTemplateConfig(): TemplateConfig {
  return {
    appMeta: {
      name: "bot",
      assistantName: "bot",
    },
    auth: {
      enabled: true,
      requireAuth: true,
      apiBaseUrl: "",
      clientKey: "default-mobile-app",
      loginTitle: "Welcome back",
      registerTitle: "Create your account",
      helperText: "Sign in to continue to your generated mobile app.",
      loginAccountLabel: "Account",
      loginPasswordLabel: "Password",
      loginSwitchText: "New here? Create an account",
      registerUsernameLabel: "Username",
      registerEmailLabel: "Email",
      registerPasswordLabel: "Password",
      registerSwitchText: "Already have an account? Sign in",
      loginButtonText: "Sign in",
      registerButtonText: "Create account",
      loginButtonBackground: "#16adfd",
      registerButtonBackground: "#16adfd",
    },
    backend: {
      provider: "zmodo",
      hosts: {
        appBaseUrl: "",
        deviceBaseUrl: "",
        alarmBaseUrl: "",
        storageBaseUrl: "",
      },
      whepBaseUrl: "",
      liveUrlFieldPreference: [
        "whep_url",
        "webrtc_whep_url",
        "hls_url",
        "live_stream_url",
        "webrtc_url",
        "mjpeg_url",
        "stream_url",
      ],
    },
    theme: {
      mode: "light",
      accent: "#16adfd",
    },
    home: {
      greeting: "Ask me anything or tap the logo above to view your selected modules.",
      inputPlaceholder: "Ask bot anything...",
      emptyStateTitle: "Open modules from the logo above.",
      starterPrompts: [],
      micButtonBackground: "#f5f6fb",
      sendButtonBackground: "#16adfd",
    },
    typography: {},
    textColors: {},
    modules: {
      selected: ["iot", "calendar", "quickPay"],
      cards: {
        iot: {
          eyebrow: "SMART HOME",
          title: "Front Door",
          description: "Package detected - Just now",
          cta: "View live >",
          heightPreset: "default",
        },
        financial: {
          eyebrow: "PORTFOLIO",
          value: "$48,240",
          changeLabel: "today",
          heightPreset: "default",
        },
        calendar: {
          eyebrow: "THIS WEEK",
          heightPreset: "default",
        },
        quickPay: {
          eyebrow: "QUICK PAY",
          title: "Rent due",
          heightPreset: "default",
        },
      },
    },
    cameras: [
      {
        id: "frontDoor",
        label: CAMERA_LABELS.frontDoor,
        placeholderImage: CAMERA_IMAGES.frontDoor,
        enabled: true,
        configInput: "",
      },
    ],
    actions: [],
    settings: {
      pageTitle: "Settings",
      modulesSectionTitle: "Modules",
      modulesCardTitle: "Top Modules",
      modulesCardSubtitle: "Edit what appears above chat",
      modulesCardCta: "Edit",
      appearanceSectionTitle: "Appearance",
      appearanceCardTitle: "Theme mode",
      appearanceCardSubtitle: "Switch between light and dark appearance",
      aboutSectionTitle: "About",
      versionLabel: "v1.0.0",
      sections: [],
    },
  };
}

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");
  const bigint = Number.parseInt(normalized, 16);
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  };
}

function toRgba(hex: string, alpha: number) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function buildFlutbotPalette(
  mode: TemplateConfig["theme"]["mode"],
  accent: string,
): FlutbotPalette {
  if (mode === "light") {
    return {
      bg: "#edeef7",
      bgAlt: "#edeef7",
      surface: "#ffffff",
      surfaceAlt: "#f5f6fb",
      border: "#d6dae8",
      borderAlt: "#bdd8f6",
      text: "#0a1a2e",
      textSecondary: "#446b96",
      textMuted: "#7398bc",
      accent,
      accentSoft: toRgba(accent, 0.16),
      isDark: false,
    };
  }

  return {
    bg: "#1d1c2a",
    bgAlt: "#1d1c2a",
    surface: "#25243a",
    surfaceAlt: "#1f1e2e",
    border: "#36334f",
    borderAlt: "#4a4666",
    text: "#e8f4fc",
    textSecondary: "#8bb5d4",
    textMuted: "#5a8ba8",
    accent,
    accentSoft: toRgba(accent, 0.18),
    isDark: true,
  };
}

export function getCameraLabel(cameraId: CameraId) {
  return CAMERA_LABELS[cameraId];
}

export function normalizeModuleSelection(selected: ModuleId[]) {
  const incoming = new Set<ModuleId>(selected.filter((item): item is ModuleId => MODULE_ORDER.includes(item)));
  incoming.add("iot");
  return MODULE_ORDER.filter((moduleId) => incoming.has(moduleId));
}

export function isFontSizeToken(value: unknown): value is FontSizeToken {
  return typeof value === "string" && FONT_SIZE_TOKEN_ORDER.includes(value as FontSizeToken);
}

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#([A-Fa-f0-9]{6})$/.test(value);
}

export function isModuleHeightPreset(value: unknown): value is ModuleHeightPreset {
  return (
    typeof value === "string" &&
    MODULE_HEIGHT_PRESET_ORDER.includes(value as ModuleHeightPreset)
  );
}

export function stepFontSizeToken(
  current: FontSizeToken,
  delta: number,
): FontSizeToken {
  const currentIndex = FONT_SIZE_TOKEN_ORDER.indexOf(current);
  const safeIndex = currentIndex >= 0 ? currentIndex : FONT_SIZE_TOKEN_ORDER.indexOf("base");
  const nextIndex = Math.max(
    0,
    Math.min(FONT_SIZE_TOKEN_ORDER.length - 1, safeIndex + delta),
  );
  return FONT_SIZE_TOKEN_ORDER[nextIndex];
}

export function stepModuleHeightPreset(
  current: ModuleHeightPreset,
  delta: number,
): ModuleHeightPreset {
  const currentIndex = MODULE_HEIGHT_PRESET_ORDER.indexOf(current);
  const safeIndex =
    currentIndex >= 0 ? currentIndex : MODULE_HEIGHT_PRESET_ORDER.indexOf("default");
  const nextIndex = Math.max(
    0,
    Math.min(MODULE_HEIGHT_PRESET_ORDER.length - 1, safeIndex + delta),
  );
  return MODULE_HEIGHT_PRESET_ORDER[nextIndex];
}

export function getFontSizeToken(
  config: TemplateConfig,
  key: string,
  fallback: FontSizeToken = "base",
) {
  const value = config.typography[key];
  return isFontSizeToken(value) ? value : fallback;
}

export function getTypographyStyle(
  config: TemplateConfig,
  key: string,
  defaultFontSize: number,
  defaultLineHeight: number,
  fallback: FontSizeToken = "base",
): CSSProperties {
  const token = getFontSizeToken(config, key, fallback);

  return {
    fontSize: `${Math.max(10, defaultFontSize + FONT_SIZE_OFFSET[token])}px`,
    lineHeight: `${Math.max(12, defaultLineHeight + LINE_HEIGHT_OFFSET[token])}px`,
  };
}

export function getTextColor(
  config: TemplateConfig,
  key: string,
  fallback: string,
) {
  const value = config.textColors[key];
  return isHexColor(value) ? value.toLowerCase() : fallback;
}

export function getSelectableTextStyle(
  config: TemplateConfig,
  key: string,
  defaultFontSize: number,
  defaultLineHeight: number,
  fallbackColor: string,
  fallbackToken: FontSizeToken = "base",
): CSSProperties {
  return {
    ...getTypographyStyle(
      config,
      key,
      defaultFontSize,
      defaultLineHeight,
      fallbackToken,
    ),
    color: getTextColor(config, key, fallbackColor),
  };
}

export function getModuleHeightPreset(
  config: TemplateConfig,
  moduleId: ModuleId,
): ModuleHeightPreset {
  const value = config.modules.cards[moduleId]?.heightPreset;
  return isModuleHeightPreset(value) ? value : "default";
}
