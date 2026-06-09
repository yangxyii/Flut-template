import { ArrowLeft, ChevronRight, MoonStar, Sun } from "lucide-react";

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

type SettingsScreenProps = {
  config: TemplateConfig;
  palette: FlutbotPalette;
  selectionMode: SelectionMode;
  selectedElementId: SelectableElementId | null;
  onBack: () => void;
  onPickElement: (elementId: SelectableElementId) => void;
  onOpenModuleSettings: () => void;
  onThemeChange: (mode: "light" | "dark") => void;
};

export function SettingsScreen({
  config,
  palette,
  selectionMode,
  selectedElementId,
  onBack,
  onPickElement,
  onOpenModuleSettings,
  onThemeChange,
}: SettingsScreenProps) {
  const isDark = config.theme.mode === "dark";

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
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <InteractiveTarget
          elementId="settings.pageTitle"
          label="Settings page title"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "settings.pageTitle"}
          capabilities={{ chatEditable: true, actionEligible: false }}
          onGesture={() => false}
          onPickElement={onPickElement}
          className="inline-block"
        >
          <div
            className="font-bold"
            style={getSelectableTextStyle(
              config,
              "settings.pageTitle",
              17,
              22,
              palette.text,
            )}
          >
            {config.settings.pageTitle}
          </div>
        </InteractiveTarget>
        <div className="h-10 w-10" />
      </div>

      <div className="flex-1 px-4 pb-6 pt-6">
        <InteractiveTarget
          elementId="settings.modules.sectionTitle"
          label="Modules section title"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "settings.modules.sectionTitle"}
          capabilities={{ chatEditable: true, actionEligible: false }}
          onGesture={() => false}
          onPickElement={onPickElement}
          className="inline-block px-1"
        >
          <div
            className="font-semibold uppercase tracking-[0.08em]"
            style={{
              ...getSelectableTextStyle(
                config,
                "settings.modules.sectionTitle",
                12,
                16,
                palette.textMuted,
                "sm",
              ),
            }}
          >
            {config.settings.modulesSectionTitle}
          </div>
        </InteractiveTarget>
        <div
          className="mt-2 overflow-hidden rounded-[16px] border"
          style={{
            borderColor: palette.border,
            backgroundColor: palette.surface,
          }}
        >
          <button
            type="button"
            onClick={onOpenModuleSettings}
            className="flex w-full items-center justify-between px-4 py-4 text-left"
          >
            <div className="flex-1">
              <div className="flex flex-col">
                <div>
                  <InteractiveTarget
                    elementId="settings.modules.cardTitle"
                    label="Modules card title"
                    selectionMode={selectionMode}
                    isSelected={selectedElementId === "settings.modules.cardTitle"}
                    capabilities={{ chatEditable: true, actionEligible: false }}
                    onGesture={() => false}
                    onPickElement={onPickElement}
                    className="inline-block"
                  >
                    <div
                      className="font-medium"
                      style={getSelectableTextStyle(
                        config,
                        "settings.modules.cardTitle",
                        15,
                        20,
                        palette.text,
                      )}
                    >
                      {config.settings.modulesCardTitle}
                    </div>
                  </InteractiveTarget>
                </div>
                <div className="mt-1">
                  <InteractiveTarget
                    elementId="settings.modules.cardSubtitle"
                    label="Modules card subtitle"
                    selectionMode={selectionMode}
                    isSelected={selectedElementId === "settings.modules.cardSubtitle"}
                    capabilities={{ chatEditable: true, actionEligible: false }}
                    onGesture={() => false}
                    onPickElement={onPickElement}
                    className="inline-block"
                  >
                    <div
                      style={{
                        ...getSelectableTextStyle(
                          config,
                          "settings.modules.cardSubtitle",
                          12,
                          16,
                          palette.textMuted,
                          "sm",
                        ),
                      }}
                    >
                      {config.settings.modulesCardSubtitle}
                    </div>
                  </InteractiveTarget>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <InteractiveTarget
                elementId="settings.modules.cardCta"
                label="Modules card CTA"
                selectionMode={selectionMode}
                isSelected={selectedElementId === "settings.modules.cardCta"}
                capabilities={{ chatEditable: true, actionEligible: false }}
                onGesture={() => false}
                onPickElement={onPickElement}
                className="inline-block"
              >
                <span
                  className="font-semibold"
                  style={{
                    ...getSelectableTextStyle(
                      config,
                      "settings.modules.cardCta",
                      13,
                      18,
                      palette.textSecondary,
                      "sm",
                    ),
                  }}
                >
                  {config.settings.modulesCardCta}
                </span>
              </InteractiveTarget>
              <ChevronRight className="h-4 w-4" style={{ color: palette.textMuted }} />
            </div>
          </button>
        </div>

        <InteractiveTarget
          elementId="settings.appearance.sectionTitle"
          label="Appearance section title"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "settings.appearance.sectionTitle"}
          capabilities={{ chatEditable: true, actionEligible: false }}
          onGesture={() => false}
          onPickElement={onPickElement}
          className="mt-7 inline-block px-1"
        >
          <div
            className="font-semibold uppercase tracking-[0.08em]"
            style={{
              ...getSelectableTextStyle(
                config,
                "settings.appearance.sectionTitle",
                12,
                16,
                palette.textMuted,
                "sm",
              ),
            }}
          >
            {config.settings.appearanceSectionTitle}
          </div>
        </InteractiveTarget>
        <div
          className="mt-2 overflow-hidden rounded-[16px] border"
          style={{
            borderColor: palette.border,
            backgroundColor: palette.surface,
          }}
        >
          <button
            type="button"
            onClick={() => onThemeChange(isDark ? "light" : "dark")}
            className="flex w-full items-center gap-3 px-4 py-4 text-left"
          >
            <div className="flex flex-1 items-center gap-3">
              {isDark ? (
                <MoonStar className="h-5 w-5" style={{ color: palette.textSecondary }} />
              ) : (
                <Sun className="h-5 w-5" style={{ color: palette.textSecondary }} />
              )}
              <div>
                <InteractiveTarget
                  elementId="settings.appearance.cardTitle"
                  label="Appearance card title"
                  selectionMode={selectionMode}
                  isSelected={selectedElementId === "settings.appearance.cardTitle"}
                  capabilities={{ chatEditable: true, actionEligible: false }}
                  onGesture={() => false}
                  onPickElement={onPickElement}
                  className="inline-block"
                >
                  <div
                    className="font-medium"
                    style={getSelectableTextStyle(
                      config,
                      "settings.appearance.cardTitle",
                      15,
                      20,
                      palette.text,
                    )}
                  >
                    {config.settings.appearanceCardTitle}
                  </div>
                </InteractiveTarget>
                <InteractiveTarget
                  elementId="settings.appearance.cardSubtitle"
                  label="Appearance card subtitle"
                  selectionMode={selectionMode}
                  isSelected={selectedElementId === "settings.appearance.cardSubtitle"}
                  capabilities={{ chatEditable: true, actionEligible: false }}
                  onGesture={() => false}
                  onPickElement={onPickElement}
                  className="mt-1 inline-block"
                >
                  <div
                    style={{
                      ...getSelectableTextStyle(
                        config,
                        "settings.appearance.cardSubtitle",
                        12,
                        16,
                        palette.textMuted,
                        "sm",
                      ),
                    }}
                  >
                    {config.settings.appearanceCardSubtitle}
                  </div>
                </InteractiveTarget>
              </div>
            </div>

            <div
              className="relative h-7 w-12 rounded-full transition-colors"
              style={{ backgroundColor: isDark ? palette.accent : palette.borderAlt }}
            >
              <div
                className="absolute top-1 h-5 w-5 rounded-full bg-white transition-all"
                style={{ left: isDark ? "24px" : "4px" }}
              />
            </div>
          </button>
        </div>

        <InteractiveTarget
          elementId="settings.about.sectionTitle"
          label="About section title"
          selectionMode={selectionMode}
          isSelected={selectedElementId === "settings.about.sectionTitle"}
          capabilities={{ chatEditable: true, actionEligible: false }}
          onGesture={() => false}
          onPickElement={onPickElement}
          className="mt-7 inline-block px-1"
        >
          <div
            className="font-semibold uppercase tracking-[0.08em]"
            style={{
              ...getSelectableTextStyle(
                config,
                "settings.about.sectionTitle",
                12,
                16,
                palette.textMuted,
                "sm",
              ),
            }}
          >
            {config.settings.aboutSectionTitle}
          </div>
        </InteractiveTarget>
        <div
          className="mt-2 overflow-hidden rounded-[16px] border"
          style={{
            borderColor: palette.border,
            backgroundColor: palette.surface,
          }}
        >
          <div className="flex items-center justify-between px-4 py-4">
            <InteractiveTarget
              elementId="settings.about.appName"
              label="About app name"
              selectionMode={selectionMode}
              isSelected={selectedElementId === "settings.about.appName"}
              capabilities={{ chatEditable: true, actionEligible: false }}
              onGesture={() => false}
              onPickElement={onPickElement}
              className="inline-block"
            >
              <div
                className="font-medium"
                style={getSelectableTextStyle(
                  config,
                  "settings.about.appName",
                  15,
                  20,
                  palette.text,
                )}
              >
                {config.appMeta.name}
              </div>
            </InteractiveTarget>
            <InteractiveTarget
              elementId="settings.about.versionLabel"
              label="About version label"
              selectionMode={selectionMode}
              isSelected={selectedElementId === "settings.about.versionLabel"}
              capabilities={{ chatEditable: true, actionEligible: false }}
              onGesture={() => false}
              onPickElement={onPickElement}
              className="inline-block"
            >
              <div
                style={{
                  ...getSelectableTextStyle(
                    config,
                    "settings.about.versionLabel",
                    14,
                    18,
                    palette.textMuted,
                    "sm",
                  ),
                }}
              >
                {config.settings.versionLabel}
              </div>
            </InteractiveTarget>
          </div>
        </div>
      </div>
    </div>
  );
}
