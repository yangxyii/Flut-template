import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";

import type {
  AuthUser,
  CameraId,
  ModuleId,
  ProjectRecord,
  RuntimeAlert,
  RuntimeCamera,
  RuntimeServices,
  SimulatorPreviewScreen,
  TemplateConfig,
} from "@/lib/projects/types";
import { FlutbotTemplate } from "@/templates/flutbot/FlutbotTemplate";
import { createDefaultTemplateConfig } from "@/templates/flutbot/default-config";
import { login, logout, register, type AuthSession } from "@/templates/flutbot/auth-client";
import { listAlerts, listCameras } from "@/templates/flutbot/runtime-client";
import "./styles.css";

type RuntimeConfigFile = {
  services?: Record<string, { base_url?: string; baseUrl?: string }>;
};

const SESSION_STORAGE_KEY = "flutbot.generated.session";

function normalizeRuntimeServices(runtime: RuntimeConfigFile | null): RuntimeServices {
  const services: RuntimeServices = {};
  for (const [key, service] of Object.entries(runtime?.services ?? {})) {
    const baseUrl = (service.base_url ?? service.baseUrl ?? "").trim().replace(/\/+$/, "");
    if (baseUrl) services[key] = { baseUrl };
  }
  return services;
}

function applyRuntimeServices(config: TemplateConfig, services: RuntimeServices): TemplateConfig {
  const identity = services.identity?.baseUrl ?? config.auth.apiBaseUrl;
  const devices = services.devices?.baseUrl ?? config.backend.hosts.deviceBaseUrl;
  const events = services.events?.baseUrl ?? config.backend.hosts.alarmBaseUrl;
  const assets = services.assets?.baseUrl ?? config.backend.hosts.storageBaseUrl;
  const live = services.live_webrtc?.baseUrl ?? config.backend.whepBaseUrl;

  return {
    ...config,
    auth: {
      ...config.auth,
      apiBaseUrl: identity,
    },
    backend: {
      ...config.backend,
      hosts: {
        ...config.backend.hosts,
        appBaseUrl: identity,
        deviceBaseUrl: devices,
        alarmBaseUrl: events,
        storageBaseUrl: assets,
      },
      whepBaseUrl: live,
    },
  };
}

function createAppConfig(runtimeServices: RuntimeServices): TemplateConfig {
  const config = createDefaultTemplateConfig();
  config.appMeta.name = "IOTEK Vision";
  config.appMeta.assistantName = "IOTEK Assistant";
  config.theme.mode = "light";
  config.theme.accent = "#16adfd";
  config.auth.loginTitle = "Welcome to IOTEK";
  config.auth.helperText = "Sign in to continue to IOTEK's generated mobile app.";
  config.home.greeting = "Good afternoon. IOTEK systems are calm and connected.";
  config.home.inputPlaceholder = "Ask IOTEK Assistant for a quick update...";
  config.home.sendButtonBackground = "#16adfd";
  config.home.micButtonBackground = "#f5f6fb";
  return applyRuntimeServices(config, runtimeServices);
}

function createInitialState(): ProjectRecord["simulatorState"] {
  return {
    currentScreen: "home",
    selectedCameraId: "frontDoor",
    modulesExpanded: false,
    sidebarTab: null,
    settingsSection: "general",
    selectionMode: "none",
    selectedElementId: null,
    auth: {
      screen: "login",
      user: null,
      error: null,
    },
  };
}

function readSavedSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.access_token && parsed?.user ? parsed : null;
  } catch {
    return null;
  }
}

function saveSession(session: AuthSession | null) {
  try {
    if (session) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Local storage is optional in embedded previews.
  }
}

function App() {
  const [runtimeServices, setRuntimeServices] = useState<RuntimeServices>({});
  const [simulatorState, setSimulatorState] = useState<ProjectRecord["simulatorState"]>(
    () => createInitialState(),
  );
  const [previewScreen, setPreviewScreen] = useState<SimulatorPreviewScreen>("live");
  const [authSession, setAuthSession] = useState<AuthSession | null>(() => readSavedSession());
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [runtimeCameras, setRuntimeCameras] = useState<RuntimeCamera[]>([]);
  const [runtimeAlerts, setRuntimeAlerts] = useState<RuntimeAlert[]>([]);
  const [runtimeLoading, setRuntimeLoading] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const config = useMemo(() => createAppConfig(runtimeServices), [runtimeServices]);

  useEffect(() => {
    let cancelled = false;
    fetch("/runtime-config.json")
      .then((response) => (response.ok ? response.json() : null))
      .then((body: RuntimeConfigFile | null) => {
        if (!cancelled) setRuntimeServices(normalizeRuntimeServices(body));
      })
      .catch(() => {
        if (!cancelled) setRuntimeServices({});
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!authSession) return;
    setSimulatorState((current) => ({
      ...current,
      auth: {
        screen: "authenticated",
        user: authSession.user,
        error: null,
      },
    }));
    if (authSession.runtimeServices) {
      setRuntimeServices((current) => ({ ...current, ...authSession.runtimeServices }));
    }
  }, [authSession]);

  useEffect(() => {
    if (simulatorState.auth.screen !== "authenticated" || !authSession?.access_token) return;
    void refreshRuntimeData(authSession.access_token);
  }, [authSession?.access_token, simulatorState.auth.screen]);

  function showToast(message: string) {
    setToastMessage(message);
    window.setTimeout(() => setToastMessage(null), 1600);
  }

  async function refreshRuntimeData(accessToken = authSession?.access_token) {
    if (!accessToken) return;
    setRuntimeLoading(true);
    setRuntimeError(null);
    try {
      const [cameras, alerts] = await Promise.all([
        listCameras(config, accessToken),
        listAlerts(config, accessToken).catch(() => [] as RuntimeAlert[]),
      ]);
      setRuntimeCameras(cameras);
      setRuntimeAlerts(alerts);
    } catch (error) {
      setRuntimeError(error instanceof Error ? error.message : "Could not load app data.");
    } finally {
      setRuntimeLoading(false);
    }
  }

  async function handleLogin(input: { account: string; password: string }) {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await login(config.auth, input);
      saveSession(session);
      setAuthSession(session);
      if (session.runtimeServices) setRuntimeServices((current) => ({ ...current, ...session.runtimeServices }));
      setPreviewScreen("live");
      showToast("Signed in");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not sign in.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleRegister(input: { username: string; email: string; password: string }) {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const session = await register(config.auth, input);
      saveSession(session);
      setAuthSession(session);
      if (session.runtimeServices) setRuntimeServices((current) => ({ ...current, ...session.runtimeServices }));
      setPreviewScreen("live");
      showToast("Account created");
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not create account.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    const refreshToken = authSession?.refresh_token;
    if (refreshToken) {
      await logout(config.auth, refreshToken).catch(() => undefined);
    }
    saveSession(null);
    setAuthSession(null);
    setRuntimeCameras([]);
    setRuntimeAlerts([]);
    setSimulatorState((current) => ({
      ...current,
      currentScreen: "home",
      auth: {
        screen: "login",
        user: null,
        error: null,
      },
    }));
    setPreviewScreen("live");
  }

  function navigate(screen: ProjectRecord["simulatorState"]["currentScreen"]) {
    setSimulatorState((current) => ({ ...current, currentScreen: screen }));
    setPreviewScreen("live");
  }

  function selectCamera(cameraId: CameraId) {
    setSimulatorState((current) => ({
      ...current,
      currentScreen: "camera-detail",
      selectedCameraId: cameraId,
    }));
    setPreviewScreen("live");
  }

  function toggleModule(moduleId: ModuleId) {
    showToast(`${moduleId} module updated`);
  }

  return (
    <div className="generated-app-root">
      <FlutbotTemplate
        config={config}
        simulatorState={simulatorState}
        previewScreen={previewScreen}
        selectionMode="none"
        selectedElementId={null}
        toastMessage={toastMessage}
        authLoading={authLoading}
        authError={authError}
        runtimeCameras={runtimeCameras}
        runtimeAlerts={runtimeAlerts}
        runtimeLoading={runtimeLoading}
        runtimeError={runtimeError}
        runtimeAccessToken={authSession?.access_token ?? null}
        onNavigate={navigate}
        onToggleModules={() =>
          setSimulatorState((current) => ({ ...current, modulesExpanded: !current.modulesExpanded }))
        }
        onSelectCamera={selectCamera}
        onToggleModule={toggleModule}
        onThemeChange={(mode) => {
          showToast(mode === "dark" ? "Dark mode on" : "Light mode on");
        }}
        onAuthLogin={handleLogin}
        onAuthRegister={handleRegister}
        onAuthScreenChange={(screen) => {
          setSimulatorState((current) => ({
            ...current,
            auth: { ...current.auth, screen },
          }));
          setPreviewScreen(screen);
        }}
        onAuthLogout={handleLogout}
        onCameraAdded={() => refreshRuntimeData()}
        onTargetGesture={() => false}
        onPickElement={() => undefined}
      />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
