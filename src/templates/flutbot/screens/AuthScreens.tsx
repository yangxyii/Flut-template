"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { Bot, LockKeyhole, Mail, UserRound } from "lucide-react";

import type {
  SelectableElementId,
  SelectionMode,
  TemplateConfig,
} from "@/lib/projects/types";
import {
  getSelectableTextStyle,
  type FlutbotPalette,
} from "@/templates/flutbot/default-config";
import { InteractiveTarget } from "@/templates/flutbot/InteractiveTarget";

type LoginInput = {
  account: string;
  password: string;
};

type RegisterInput = {
  username: string;
  email: string;
  password: string;
};

type AuthScreenBaseProps = {
  config: TemplateConfig;
  palette: FlutbotPalette;
  isLoading: boolean;
  error: string | null;
  selectionMode: SelectionMode;
  selectedElementId: SelectableElementId | null;
  onPickElement: (elementId: SelectableElementId) => void;
  onSwitchScreen: (screen: "login" | "register") => void;
};

type LoginScreenProps = AuthScreenBaseProps & {
  onLogin: (input: LoginInput) => void;
};

type RegisterScreenProps = AuthScreenBaseProps & {
  onRegister: (input: RegisterInput) => void;
};

function FieldIcon({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/70">
      {children}
    </div>
  );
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

function TextField({
  config,
  label,
  labelElementId,
  value,
  type = "text",
  placeholder,
  name,
  autoComplete = "off",
  icon,
  onChange,
  selectionMode,
  selectedElementId,
  onPickElement,
}: {
  config: TemplateConfig;
  label: string;
  labelElementId: SelectableElementId;
  value: string;
  type?: string;
  placeholder: string;
  name: string;
  autoComplete?: string;
  icon: ReactNode;
  onChange: (value: string) => void;
  selectionMode: SelectionMode;
  selectedElementId: SelectableElementId | null;
  onPickElement: (elementId: SelectableElementId) => void;
}) {
  return (
    <label className="block">
      <InteractiveTarget
        elementId={labelElementId}
        label={label}
        selectionMode={selectionMode}
        isSelected={selectedElementId === labelElementId}
        capabilities={{ chatEditable: true, actionEligible: false }}
        onGesture={() => false}
        onPickElement={onPickElement}
        className="mb-2 inline-block"
      >
        <div
          className="font-semibold uppercase tracking-[0.1em] text-slate-500"
          style={getSelectableTextStyle(
            config,
            labelElementId,
            12,
            16,
            "#64748b",
          )}
        >
          {label}
        </div>
      </InteractiveTarget>
      <div className="flex items-center gap-2 rounded-[18px] border border-[#d6dae8] bg-white/82 px-3 py-2.5">
        <FieldIcon>{icon}</FieldIcon>
        <input
          name={name}
          autoComplete={autoComplete}
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          type={type}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 border-0 bg-transparent text-[15px] font-medium text-slate-900 outline-none placeholder:text-slate-400"
        />
      </div>
    </label>
  );
}

function AuthShell({
  config,
  palette,
  title,
  subtitle,
  titleElementId,
  helperElementId,
  selectionMode,
  selectedElementId,
  onPickElement,
  children,
}: {
  config: TemplateConfig;
  palette: FlutbotPalette;
  title: string;
  subtitle: string;
  titleElementId: SelectableElementId;
  helperElementId?: SelectableElementId;
  selectionMode: SelectionMode;
  selectedElementId: SelectableElementId | null;
  onPickElement: (elementId: SelectableElementId) => void;
  children: ReactNode;
}) {
  return (
    <div
      className="flex h-full flex-col overflow-y-auto px-5 pb-6 pt-6 scrollbar-thin"
      style={{ backgroundColor: palette.bg, color: palette.text }}
    >
      <div className="flex flex-1 flex-col justify-center">
        <div className="mb-7 text-center">
          <div
            className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full shadow-[0_18px_36px_rgba(22,173,253,0.18)]"
            style={{ backgroundColor: palette.accent }}
          >
            <Bot className="h-8 w-8 text-white" />
          </div>
          <InteractiveTarget
            elementId={titleElementId}
            label={titleElementId === "auth.login.title" ? "Login title" : "Register title"}
            selectionMode={selectionMode}
            isSelected={selectedElementId === titleElementId}
            capabilities={{ chatEditable: true, actionEligible: false }}
            onGesture={() => false}
            onPickElement={onPickElement}
            className="mx-auto inline-block"
          >
            <div
              className="font-extrabold tracking-[-0.03em]"
              style={getSelectableTextStyle(
                config,
                titleElementId,
                24,
                28,
                palette.text,
              )}
            >
              {title}
            </div>
          </InteractiveTarget>
          <InteractiveTarget
            elementId={helperElementId ?? "auth.helperText"}
            label="Auth helper text"
            selectionMode={selectionMode}
            isSelected={selectedElementId === (helperElementId ?? "auth.helperText")}
            capabilities={{ chatEditable: true, actionEligible: false }}
            onGesture={() => false}
            onPickElement={onPickElement}
            className="mx-auto mt-2 block max-w-[280px]"
          >
            <div
              style={{
                ...getSelectableTextStyle(
                  config,
                  helperElementId ?? "auth.helperText",
                  13,
                  24,
                  palette.textMuted,
                ),
              }}
            >
              {subtitle || config.auth.helperText}
            </div>
          </InteractiveTarget>
        </div>

        {children}
      </div>
    </div>
  );
}

export function LoginScreen({
  config,
  palette,
  isLoading,
  error,
  selectionMode,
  selectedElementId,
  onPickElement,
  onLogin,
  onSwitchScreen,
}: LoginScreenProps) {
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  function submit() {
    const nextAccount = account.trim();
    if (!nextAccount || !password) {
      setLocalError("Enter your username or email and password.");
      return;
    }
    if (!config.auth.apiBaseUrl.trim()) {
      setLocalError("Set the API Base URL before signing in.");
      return;
    }

    setLocalError(null);
    onLogin({ account: nextAccount, password });
  }

  return (
    <AuthShell
      config={config}
      palette={palette}
      title={config.auth.loginTitle}
      subtitle={config.auth.helperText}
      titleElementId="auth.login.title"
      helperElementId="auth.helperText"
      selectionMode={selectionMode}
      selectedElementId={selectedElementId}
      onPickElement={onPickElement}
    >
      <div className="space-y-4">
        <TextField
          config={config}
          label={config.auth.loginAccountLabel}
          labelElementId="auth.login.accountLabel"
          value={account}
          name="visios-preview-account"
          autoComplete="off"
          placeholder="username or email"
          icon={<UserRound className="h-4 w-4 text-[#16adfd]" />}
          onChange={setAccount}
          selectionMode={selectionMode}
          selectedElementId={selectedElementId}
          onPickElement={onPickElement}
        />
        <TextField
          config={config}
          label={config.auth.loginPasswordLabel}
          labelElementId="auth.login.passwordLabel"
          value={password}
          name="visios-preview-login-passcode"
          autoComplete="new-password"
          type="password"
          placeholder="Password123"
          icon={<LockKeyhole className="h-4 w-4 text-[#6d68f5]" />}
          onChange={setPassword}
          selectionMode={selectionMode}
          selectedElementId={selectedElementId}
          onPickElement={onPickElement}
        />

        {localError || error ? (
          <div className="rounded-[16px] border border-[#ffd5d5] bg-[#fff4f4] px-3 py-2 text-[13px] font-medium text-[#d64d4d]">
            {localError ?? error}
          </div>
        ) : null}

        <InteractiveTarget
          elementId="auth.login.button"
          label="Login button"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "auth.login.button"}
          capabilities={{ chatEditable: true, actionEligible: false }}
          onGesture={() => false}
          onPickElement={onPickElement}
          className="block"
        >
          <button
            type="button"
            onClick={() => {
              if (selectionMode === "none") submit();
            }}
            disabled={isLoading}
            className="flex w-full items-center justify-center rounded-[20px] px-4 py-3 text-[15px] font-bold disabled:opacity-55"
            style={{
              backgroundColor: config.auth.loginButtonBackground,
              color: getButtonTextColor(config.auth.loginButtonBackground),
            }}
          >
            {isLoading ? "Signing in..." : config.auth.loginButtonText}
          </button>
        </InteractiveTarget>

        <InteractiveTarget
          elementId="auth.login.switchText"
          label="Login switch text"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "auth.login.switchText"}
          capabilities={{ chatEditable: true, actionEligible: false }}
          onGesture={() => false}
          onPickElement={onPickElement}
          className="block"
        >
          <button
            type="button"
            onClick={() => {
              if (selectionMode === "none") onSwitchScreen("register");
            }}
            className="w-full text-center font-semibold"
            style={{
              ...getSelectableTextStyle(
                config,
                "auth.login.switchText",
                13,
                17,
                palette.textSecondary,
              ),
            }}
          >
            {config.auth.loginSwitchText}
          </button>
        </InteractiveTarget>

      </div>
    </AuthShell>
  );
}

export function RegisterScreen({
  config,
  palette,
  isLoading,
  error,
  selectionMode,
  selectedElementId,
  onPickElement,
  onRegister,
  onSwitchScreen,
}: RegisterScreenProps) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  function submit() {
    const nextUsername = username.trim().toLowerCase();
    const nextEmail = email.trim().toLowerCase();

    if (!/^[a-z0-9._-]{3,32}$/.test(nextUsername)) {
      setLocalError("Username must be 3-32 characters: letters, numbers, ., _, or -.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nextEmail)) {
      setLocalError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setLocalError("Password must be at least 8 characters.");
      return;
    }
    if (!config.auth.apiBaseUrl.trim()) {
      setLocalError("Set the API Base URL before creating an account.");
      return;
    }

    setLocalError(null);
    onRegister({ username: nextUsername, email: nextEmail, password });
  }

  return (
    <AuthShell
      config={config}
      palette={palette}
      title={config.auth.registerTitle}
      subtitle={config.auth.helperText}
      titleElementId="auth.register.title"
      helperElementId="auth.helperText"
      selectionMode={selectionMode}
      selectedElementId={selectedElementId}
      onPickElement={onPickElement}
    >
      <div className="space-y-4">
        <TextField
          config={config}
          label={config.auth.registerUsernameLabel}
          labelElementId="auth.register.usernameLabel"
          value={username}
          name="visios-preview-new-username"
          autoComplete="off"
          placeholder="camera_user"
          icon={<UserRound className="h-4 w-4 text-[#16adfd]" />}
          onChange={setUsername}
          selectionMode={selectionMode}
          selectedElementId={selectedElementId}
          onPickElement={onPickElement}
        />
        <TextField
          config={config}
          label={config.auth.registerEmailLabel}
          labelElementId="auth.register.emailLabel"
          value={email}
          name="visios-preview-new-email"
          autoComplete="off"
          placeholder="user@example.com"
          icon={<Mail className="h-4 w-4 text-[#16adfd]" />}
          onChange={setEmail}
          selectionMode={selectionMode}
          selectedElementId={selectedElementId}
          onPickElement={onPickElement}
        />
        <TextField
          config={config}
          label={config.auth.registerPasswordLabel}
          labelElementId="auth.register.passwordLabel"
          value={password}
          name="visios-preview-new-passcode"
          autoComplete="new-password"
          type="password"
          placeholder="Password123"
          icon={<LockKeyhole className="h-4 w-4 text-[#6d68f5]" />}
          onChange={setPassword}
          selectionMode={selectionMode}
          selectedElementId={selectedElementId}
          onPickElement={onPickElement}
        />

        {localError || error ? (
          <div className="rounded-[16px] border border-[#ffd5d5] bg-[#fff4f4] px-3 py-2 text-[13px] font-medium text-[#d64d4d]">
            {localError ?? error}
          </div>
        ) : null}

        <InteractiveTarget
          elementId="auth.register.button"
          label="Register button"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "auth.register.button"}
          capabilities={{ chatEditable: true, actionEligible: false }}
          onGesture={() => false}
          onPickElement={onPickElement}
          className="block"
        >
          <button
            type="button"
            onClick={() => {
              if (selectionMode === "none") submit();
            }}
            disabled={isLoading}
            className="flex w-full items-center justify-center rounded-[20px] px-4 py-3 text-[15px] font-bold disabled:opacity-55"
            style={{
              backgroundColor: config.auth.registerButtonBackground,
              color: getButtonTextColor(config.auth.registerButtonBackground),
            }}
          >
            {isLoading ? "Creating account..." : config.auth.registerButtonText}
          </button>
        </InteractiveTarget>

        <InteractiveTarget
          elementId="auth.register.switchText"
          label="Register switch text"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "auth.register.switchText"}
          capabilities={{ chatEditable: true, actionEligible: false }}
          onGesture={() => false}
          onPickElement={onPickElement}
          className="block"
        >
          <button
            type="button"
            onClick={() => {
              if (selectionMode === "none") onSwitchScreen("login");
            }}
            className="w-full text-center font-semibold"
            style={{
              ...getSelectableTextStyle(
                config,
                "auth.register.switchText",
                13,
                17,
                palette.textSecondary,
              ),
            }}
          >
            {config.auth.registerSwitchText}
          </button>
        </InteractiveTarget>

      </div>
    </AuthShell>
  );
}
