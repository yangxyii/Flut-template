import type { ReactNode } from "react";

import type {
  AuthUser,
  CameraId,
  GestureType,
  ModuleId,
  ProjectRecord,
  RuntimeAlert,
  RuntimeCamera,
  SelectableElementId,
  SelectionMode,
  SimulatorPreviewScreen,
  TemplateConfig,
} from "@/lib/projects/types";
import { buildFlutbotPalette } from "@/templates/flutbot/default-config";
import {
  LoginScreen,
  RegisterScreen,
} from "@/templates/flutbot/screens/AuthScreens";
import { AddCameraScreen } from "@/templates/flutbot/screens/AddCameraScreen";
import { AlertScreen } from "@/templates/flutbot/screens/PlaybackScreen";
import { CameraDetailScreen } from "@/templates/flutbot/screens/CameraDetailScreen";
import { HomeScreen } from "@/templates/flutbot/screens/HomeScreen";
import { ModuleSettingsScreen } from "@/templates/flutbot/screens/ModuleSettingsScreen";
import { SettingsScreen } from "@/templates/flutbot/screens/SettingsScreen";

const SIMULATOR_SAFE_AREA_TOP = 30;

type FlutbotTemplateProps = {
  config: TemplateConfig;
  simulatorState: ProjectRecord["simulatorState"];
  previewScreen: SimulatorPreviewScreen;
  selectionMode: SelectionMode;
  selectedElementId: SelectableElementId | null;
  toastMessage: string | null;
  authLoading: boolean;
  authError: string | null;
  runtimeCameras: RuntimeCamera[];
  runtimeAlerts: RuntimeAlert[];
  runtimeLoading: boolean;
  runtimeError: string | null;
  runtimeAccessToken: string | null;
  safeAreaTop?: number;
  onNavigate: (screen: ProjectRecord["simulatorState"]["currentScreen"]) => void;
  onToggleModules: () => void;
  onSelectCamera: (cameraId: CameraId) => void;
  onToggleModule: (moduleId: ModuleId) => void;
  onThemeChange: (mode: TemplateConfig["theme"]["mode"]) => void;
  onAuthLogin: (input: { account: string; password: string }) => void;
  onAuthRegister: (input: {
    username: string;
    email: string;
    password: string;
  }) => void;
  onAuthScreenChange: (screen: "login" | "register") => void;
  onAuthLogout: () => void;
  onCameraAdded: () => Promise<void> | void;
  onTargetGesture: (elementId: SelectableElementId, gesture: GestureType) => boolean;
  onPickElement: (elementId: SelectableElementId) => void;
};

export function FlutbotTemplate({
  config,
  simulatorState,
  previewScreen,
  selectionMode,
  selectedElementId,
  toastMessage,
  authLoading,
  authError,
  runtimeCameras,
  runtimeAlerts,
  runtimeLoading,
  runtimeError,
  runtimeAccessToken,
  safeAreaTop = SIMULATOR_SAFE_AREA_TOP,
  onNavigate,
  onToggleModules,
  onSelectCamera,
  onToggleModule,
  onThemeChange,
  onAuthLogin,
  onAuthRegister,
  onAuthScreenChange,
  onAuthLogout,
  onCameraAdded,
  onTargetGesture,
  onPickElement,
}: FlutbotTemplateProps) {
  const palette = buildFlutbotPalette(config.theme.mode, config.theme.accent);

  function withSafeArea(content: ReactNode) {
    return (
      <div
        className="relative flex h-full flex-col"
        style={{
          paddingTop: `${safeAreaTop}px`,
          backgroundColor: palette.bg,
        }}
      >
        <div className="min-h-0 flex-1">{content}</div>
        {toastMessage ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-20 z-30 flex justify-center px-6">
            <div
              className="rounded-full px-4 py-2 text-[13px] font-medium text-white shadow-[0_18px_36px_rgba(10,12,20,0.28)]"
              style={{ backgroundColor: "rgba(12,18,32,0.82)" }}
            >
              {toastMessage}
            </div>
          </div>
        ) : null}
      </div>
    );
  }

  const authRequired = config.auth.enabled && config.auth.requireAuth;
  const authState = simulatorState.auth;

  if (previewScreen === "login") {
    return withSafeArea(
      <LoginScreen
        config={config}
        palette={palette}
        isLoading={authLoading}
        error={authError ?? authState.error}
        selectionMode={selectionMode}
        selectedElementId={selectedElementId}
        onPickElement={onPickElement}
        onLogin={onAuthLogin}
        onSwitchScreen={onAuthScreenChange}
      />,
    );
  }

  if (previewScreen === "register") {
    return withSafeArea(
      <RegisterScreen
        config={config}
        palette={palette}
        isLoading={authLoading}
        error={authError ?? authState.error}
        selectionMode={selectionMode}
        selectedElementId={selectedElementId}
        onPickElement={onPickElement}
        onRegister={onAuthRegister}
        onSwitchScreen={onAuthScreenChange}
      />,
    );
  }

  if (previewScreen === "live" && authRequired && authState.screen !== "authenticated") {
    if (authState.screen === "register") {
      return withSafeArea(
        <RegisterScreen
          config={config}
          palette={palette}
          isLoading={authLoading}
          error={authError ?? authState.error}
          selectionMode={selectionMode}
          selectedElementId={selectedElementId}
          onPickElement={onPickElement}
          onRegister={onAuthRegister}
          onSwitchScreen={onAuthScreenChange}
        />,
      );
    }

    return withSafeArea(
      <LoginScreen
        config={config}
        palette={palette}
        isLoading={authLoading}
        error={authError ?? authState.error}
        selectionMode={selectionMode}
        selectedElementId={selectedElementId}
        onPickElement={onPickElement}
        onLogin={onAuthLogin}
        onSwitchScreen={onAuthScreenChange}
      />,
    );
  }

  const activeScreen =
    previewScreen === "live" ? simulatorState.currentScreen : previewScreen;

  if (activeScreen === "settings") {
    return withSafeArea(
      <SettingsScreen
        config={config}
        palette={palette}
        selectionMode={selectionMode}
        selectedElementId={selectedElementId}
        onBack={() => onNavigate("home")}
        onPickElement={onPickElement}
        onOpenModuleSettings={() => onNavigate("module-settings")}
        onThemeChange={onThemeChange}
      />,
    );
  }

  if (activeScreen === "module-settings") {
    return withSafeArea(
      <ModuleSettingsScreen
        config={config}
        palette={palette}
        onBack={() => onNavigate("home")}
        onToggleModule={onToggleModule}
      />,
    );
  }

  if (activeScreen === "camera-detail") {
    return withSafeArea(
      <CameraDetailScreen
        config={config}
        palette={palette}
        cameraId={simulatorState.selectedCameraId}
        runtimeCameras={runtimeCameras}
        runtimeLoading={runtimeLoading}
        runtimeError={runtimeError}
        selectionMode={selectionMode}
        selectedElementId={selectedElementId}
        onBack={() => onNavigate("home")}
        onOpenAlert={() => onNavigate("alert")}
        onSelectCamera={onSelectCamera}
        onAddCamera={() => onNavigate("add-camera")}
        onTargetGesture={onTargetGesture}
        onPickElement={onPickElement}
      />,
    );
  }

  if (activeScreen === "add-camera") {
    return withSafeArea(
      <AddCameraScreen
        config={config}
        palette={palette}
        authUser={authState.user as AuthUser | null}
        accessToken={runtimeAccessToken}
        onBack={() => onNavigate("camera-detail")}
        onCameraAdded={onCameraAdded}
      />,
    );
  }

  if (activeScreen === "alert") {
    return withSafeArea(
      <AlertScreen
        config={config}
        palette={palette}
        cameraId={simulatorState.selectedCameraId}
        runtimeCameras={runtimeCameras}
        runtimeAlerts={runtimeAlerts}
        runtimeLoading={runtimeLoading}
        runtimeError={runtimeError}
        selectionMode={selectionMode}
        selectedElementId={selectedElementId}
        onBack={() => onNavigate("camera-detail")}
        onPickElement={onPickElement}
      />,
    );
  }

  return withSafeArea(
    <HomeScreen
      config={config}
      palette={palette}
      simulatorState={simulatorState}
      authUser={authState.user as AuthUser | null}
      runtimeCameras={runtimeCameras}
      runtimeLoading={runtimeLoading}
      runtimeError={runtimeError}
      selectionMode={selectionMode}
      selectedElementId={selectedElementId}
      onToggleModules={onToggleModules}
      onOpenSettings={() => onNavigate("settings")}
      onOpenCamera={onSelectCamera}
      onTargetGesture={onTargetGesture}
      onPickElement={onPickElement}
      onLogout={onAuthLogout}
    />,
  );
}
