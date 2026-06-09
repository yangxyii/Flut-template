export type TemplateId = "flutbot" | "agilonbot";

export type RuntimeServiceKey =
  | "identity"
  | "devices"
  | "events"
  | "assets"
  | "live_webrtc"
  | "assistant"
  | "analytics"
  | string;

export type RuntimeService = {
  baseUrl: string;
};

export type RuntimeServices = Record<string, RuntimeService>;

export type ProjectRuntimeBinding = {
  provider: "iotek_environment";
  bindingId?: string;
  environmentId?: string;
  templateId?: TemplateId;
  configEndpoint?: string;
  configAccessToken?: string;
  services: RuntimeServices;
  initialServices?: RuntimeServices;
};

export type ProjectRuntime = ProjectRuntimeBinding;

export type ProjectSource =
  | {
      provider: "iotek";
      sourceProjectId?: string;
      revision?: string;
      previewUrl?: string;
    }
  | {
      provider: string;
      sourceProjectId?: string;
      revision?: string;
      previewUrl?: string;
    };

export type ModuleId = "iot" | "financial" | "calendar" | "quickPay";
export type FontSizeToken = "xs" | "sm" | "base" | "lg" | "xl";
export type ModuleHeightPreset = "compact" | "default" | "tall";

export type IotModuleCardConfig = {
  eyebrow: string;
  title: string;
  description: string;
  cta: string;
  heightPreset: ModuleHeightPreset;
};

export type FinancialModuleCardConfig = {
  eyebrow: string;
  value: string;
  changeLabel: string;
  heightPreset: ModuleHeightPreset;
};

export type CalendarModuleCardConfig = {
  eyebrow: string;
  heightPreset: ModuleHeightPreset;
};

export type QuickPayModuleCardConfig = {
  eyebrow: string;
  title: string;
  heightPreset: ModuleHeightPreset;
};

export type ModuleCardsConfig = {
  iot: IotModuleCardConfig;
  financial: FinancialModuleCardConfig;
  calendar: CalendarModuleCardConfig;
  quickPay: QuickPayModuleCardConfig;
};

export type CameraId =
  | "frontDoor"
  | "backDoor"
  | "garage"
  | "driveway"
  | "livingRoom"
  | "backyard";

export type SimulatorScreen =
  | "home"
  | "settings"
  | "module-settings"
  | "camera-detail"
  | "add-camera"
  | "alert";

export type SimulatorPreviewScreen =
  | "live"
  | "login"
  | "register"
  | SimulatorScreen;

export type SelectableElementScreen = Exclude<SimulatorPreviewScreen, "live">;

export type SelectionMode = "none" | "action" | "chat";

export type WorkspaceSidebarTab = "settings" | "try-device";

export type WorkspaceSettingsSection = "general" | "cameras" | "actions";

export type AuthScreen = "login" | "register" | "authenticated";

export type AuthUser = {
  id: string;
  username: string;
  email: string;
  addingToken?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type RuntimeCamera = {
  slotId: CameraId;
  backendId: string;
  label: string;
  online: boolean;
  snapshotUrl: string | null;
  liveUrl: string | null;
  raw: Record<string, unknown>;
};

export type RuntimeAlert = {
  id: string;
  cameraBackendId: string | null;
  cameraLabel: string | null;
  title: string;
  summary: string;
  createdAt: string | null;
  thumbnailUrl: string | null;
  clipUrl: string | null;
  raw: Record<string, unknown>;
};

export type GestureType =
  | "tap"
  | "doubleTap"
  | "longPress"
  | "swipeLeft"
  | "swipeRight";

export type ActionTargetId =
  | "home.logo"
  | `home.module.${ModuleId}.card`
  | "camera-detail.preview"
  | `camera-detail.thumbnail.${CameraId}`;

export type SelectableElementId =
  | ActionTargetId
  | "auth.login.title"
  | "auth.login.button"
  | "auth.login.accountLabel"
  | "auth.login.passwordLabel"
  | "auth.login.switchText"
  | "auth.register.title"
  | "auth.register.button"
  | "auth.register.usernameLabel"
  | "auth.register.emailLabel"
  | "auth.register.passwordLabel"
  | "auth.register.switchText"
  | "auth.helperText"
  | "home.hero.title"
  | "home.hero.greeting"
  | "home.composer.placeholder"
  | "home.composer.micButton"
  | "home.composer.sendButton"
  | "home.module.iot.eyebrow"
  | "home.module.iot.title"
  | "home.module.iot.description"
  | "home.module.iot.cta"
  | "home.module.financial.eyebrow"
  | "home.module.financial.value"
  | "home.module.financial.changeLabel"
  | "home.module.calendar.eyebrow"
  | "home.module.quickPay.eyebrow"
  | "home.module.quickPay.title"
  | "camera-detail.header.title"
  | "camera-detail.preview.title"
  | "camera-detail.section.cameras"
  | `camera-detail.thumbnail.${CameraId}.label`
  | "alert.pageTitle"
  | "alert.preview.cameraTag"
  | "alert.preview.statusTag"
  | "alert.preview.liveBadge"
  | "alert.controls.timestamp"
  | "settings.pageTitle"
  | "settings.modules.sectionTitle"
  | "settings.modules.cardTitle"
  | "settings.modules.cardSubtitle"
  | "settings.modules.cardCta"
  | "settings.appearance.sectionTitle"
  | "settings.appearance.cardTitle"
  | "settings.appearance.cardSubtitle"
  | "settings.about.sectionTitle"
  | "settings.about.appName"
  | "settings.about.versionLabel";

export type SelectableElementDefinition = {
  id: SelectableElementId;
  label: string;
  screen: SelectableElementScreen;
  description: string;
  editableFields: string[];
  capabilities: {
    chatEditable: boolean;
    actionEligible: boolean;
  };
};

export type ChatSelectionContext = {
  elementId: SelectableElementId;
  label: string;
  screen: SelectableElementScreen;
  description: string;
  editableFields: string[];
};

export type BuiltInAction =
  | {
      type: "selectCamera";
      cameraId: CameraId;
    }
  | {
      type: "cycleCamera";
      direction: "next" | "prev";
    }
  | {
      type: "navigate";
      screen: SimulatorScreen;
    }
  | {
      type: "toggleModules";
    }
  | {
      type: "showToast";
      message: string;
    }
  | {
      type: "noop";
    };

export type ActionBinding = {
  id: string;
  targetId: ActionTargetId;
  gesture: GestureType;
  action: BuiltInAction;
};

export type ActionPatchOperation =
  | {
      mode?: "upsert";
      id?: string;
      targetId: ActionTargetId;
      gesture: GestureType;
      action: BuiltInAction;
    }
  | {
      mode: "delete";
      id?: string;
      targetId: ActionTargetId;
      gesture: GestureType;
    };

export type ChatRole = "system" | "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: string;
  selectionBadge?: string | null;
};

export type AgilonBotMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export type AgilonBotConfig = {
  appMeta: {
    name: string;
    assistantName: string;
    companyName: string;
    version: string;
  };
  auth: {
    apiBaseUrl: string;
    loginTitle: string;
    helperText: string;
  };
  chat: {
    apiBaseUrl: string;
    endpoint: string;
    inputPlaceholder: string;
  };
  theme: {
    mode: "light" | "dark";
    accent: string;
  };
  dashboard: {
    cashBalance: string;
    runway: string;
    monthlyRevenue: string;
    pendingInvoices: number;
    pendingInvoiceTotal: string;
    headcount: number;
    openRoles: string[];
    upcomingMeetings: Array<{
      title: string;
      time: string;
      attendees: number;
    }>;
    overdueTasks: number;
    topPerformers: string[];
    alerts: string[];
  };
  messages: AgilonBotMessage[];
};

export type TemplateConfig = {
  appMeta: {
    name: string;
    assistantName: string;
  };
  auth: {
    enabled: boolean;
    requireAuth: boolean;
    apiBaseUrl: string;
    clientKey: string;
    loginTitle: string;
    registerTitle: string;
    helperText: string;
    loginAccountLabel: string;
    loginPasswordLabel: string;
    loginSwitchText: string;
    registerUsernameLabel: string;
    registerEmailLabel: string;
    registerPasswordLabel: string;
    registerSwitchText: string;
    loginButtonText: string;
    registerButtonText: string;
    loginButtonBackground: string;
    registerButtonBackground: string;
  };
  backend: {
    provider: "zmodo";
    hosts: {
      appBaseUrl: string;
      deviceBaseUrl: string;
      alarmBaseUrl: string;
      storageBaseUrl: string;
    };
    whepBaseUrl: string;
    liveUrlFieldPreference: string[];
  };
  theme: {
    mode: "light" | "dark";
    accent: string;
  };
  home: {
    greeting: string;
    inputPlaceholder: string;
    emptyStateTitle: string;
    starterPrompts: string[];
    micButtonBackground: string;
    sendButtonBackground: string;
  };
  typography: Partial<Record<string, FontSizeToken>>;
  textColors: Partial<Record<string, string>>;
  modules: {
    selected: ModuleId[];
    cards: ModuleCardsConfig;
  };
  cameras: Array<{
    id: CameraId;
    label: string;
    placeholderImage: string;
    enabled: boolean;
    configInput: string;
  }>;
  actions: ActionBinding[];
  settings: {
    pageTitle: string;
    modulesSectionTitle: string;
    modulesCardTitle: string;
    modulesCardSubtitle: string;
    modulesCardCta: string;
    appearanceSectionTitle: string;
    appearanceCardTitle: string;
    appearanceCardSubtitle: string;
    aboutSectionTitle: string;
    versionLabel: string;
    sections: Array<{ title: string; items: string[] }>;
  };
  agilon?: AgilonBotConfig;
};

export type TemplatePatch = {
  appMeta?: Partial<TemplateConfig["appMeta"]>;
  auth?: Partial<TemplateConfig["auth"]>;
  backend?: Partial<TemplateConfig["backend"]> & {
    hosts?: Partial<TemplateConfig["backend"]["hosts"]>;
  };
  theme?: Partial<TemplateConfig["theme"]>;
  home?: Partial<TemplateConfig["home"]>;
  typography?: Partial<Record<string, FontSizeToken>>;
  textColors?: Partial<Record<string, string>>;
  modules?: {
    selected?: ModuleId[];
    cards?: {
      iot?: Partial<IotModuleCardConfig>;
      financial?: Partial<FinancialModuleCardConfig>;
      calendar?: Partial<CalendarModuleCardConfig>;
      quickPay?: Partial<QuickPayModuleCardConfig>;
    };
  };
  cameras?: Array<{
    id: CameraId;
    label?: string;
    configInput?: string;
  }>;
  actions?: ActionPatchOperation[];
  settings?: {
    pageTitle?: string;
    modulesSectionTitle?: string;
    modulesCardTitle?: string;
    modulesCardSubtitle?: string;
    modulesCardCta?: string;
    appearanceSectionTitle?: string;
    appearanceCardTitle?: string;
    appearanceCardSubtitle?: string;
    aboutSectionTitle?: string;
    versionLabel?: string;
    sections?: Array<{ title: string; items: string[] }>;
  };
};

export type ProjectRecord = {
  id: string;
  title: string;
  templateId: TemplateId;
  requirementText: string;
  createdAt: string;
  updatedAt: string;
  bootstrapPending: boolean;
  chatHistory: ChatMessage[];
  config: TemplateConfig;
  runtime?: ProjectRuntime | null;
  source?: ProjectSource | null;
  simulatorState: {
    currentScreen: SimulatorScreen;
    selectedCameraId: CameraId | null;
    modulesExpanded: boolean;
    sidebarTab: WorkspaceSidebarTab | null;
    settingsSection: WorkspaceSettingsSection;
    selectionMode: SelectionMode;
    selectedElementId: SelectableElementId | null;
    auth: {
      screen: AuthScreen;
      user: AuthUser | null;
      error: string | null;
    };
  };
};

export type ProjectSnapshot = {
  version: 1;
  requirementText: string;
  bootstrapPending?: boolean;
  chatHistory: ChatMessage[];
  config: TemplateConfig;
  runtime?: ProjectRuntime | null;
  source?: ProjectSource | null;
  simulatorState: {
    currentScreen: SimulatorScreen;
    selectedCameraId: CameraId | null;
    modulesExpanded: boolean;
    auth: {
      screen: AuthScreen;
    };
  };
};

export type ChatApiResponse = {
  assistantMessage: string;
  templatePatch: TemplatePatch | null;
};

export type ProjectSummary = Pick<
  ProjectRecord,
  "id" | "title" | "requirementText" | "templateId" | "updatedAt" | "createdAt"
>;

export const MODULE_ORDER: ModuleId[] = [
  "iot",
  "financial",
  "calendar",
  "quickPay",
];

export const CAMERA_ORDER: CameraId[] = [
  "frontDoor",
  "backDoor",
  "garage",
  "driveway",
  "livingRoom",
  "backyard",
];
