import { ArrowLeft, Check } from "lucide-react";

import type { ModuleId, TemplateConfig } from "@/lib/projects/types";
import {
  FLUTBOT_MODULE_OPTIONS,
  type FlutbotPalette,
} from "@/templates/flutbot/default-config";

type ModuleSettingsScreenProps = {
  config: TemplateConfig;
  palette: FlutbotPalette;
  onBack: () => void;
  onToggleModule: (moduleId: ModuleId) => void;
};

export function ModuleSettingsScreen({
  config,
  palette,
  onBack,
  onToggleModule,
}: ModuleSettingsScreenProps) {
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
        <div className="text-[17px] font-bold">Edit Modules</div>
        <div className="h-10 w-10" />
      </div>

      <div className="px-5 pb-6 pt-4">
        <div className="mb-5 text-sm leading-6" style={{ color: palette.textSecondary }}>
          Choose what appears above chat. IOT is always enabled.
        </div>

        <div className="space-y-3">
          {FLUTBOT_MODULE_OPTIONS.map((moduleItem) => {
            const active = config.modules.selected.includes(moduleItem.id);

            return (
              <button
                key={moduleItem.id}
                type="button"
                onClick={() => onToggleModule(moduleItem.id)}
                disabled={moduleItem.required}
                className="w-full rounded-[18px] border px-4 py-4 text-left transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed"
                style={{
                  borderColor: active ? palette.accent : palette.border,
                  backgroundColor: active
                    ? palette.isDark
                      ? "rgba(31,47,67,0.92)"
                      : "#e7f5ff"
                    : palette.surface,
                  opacity: moduleItem.required ? 0.98 : 1,
                }}
              >
                <div className="flex items-start gap-3">
                  <div
                    className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border"
                    style={{
                      borderColor: active ? palette.accent : palette.borderAlt,
                      backgroundColor: active ? palette.accent : palette.bgAlt,
                    }}
                  >
                    {active ? (
                      <Check className="h-3.5 w-3.5 text-white" />
                    ) : null}
                  </div>

                  <div className="flex-1">
                    <div className="text-[15px] font-semibold">{moduleItem.title}</div>
                    <div className="mt-1 text-[13px]" style={{ color: palette.textSecondary }}>
                      {moduleItem.subtitle}
                    </div>
                    <div className="mt-2 text-[12px] leading-5" style={{ color: palette.textMuted }}>
                      {moduleItem.description}
                    </div>
                  </div>

                  {moduleItem.required ? (
                    <div
                      className="rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em]"
                      style={{
                        backgroundColor: palette.surfaceAlt,
                        color: palette.accent,
                      }}
                    >
                      Required
                    </div>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
