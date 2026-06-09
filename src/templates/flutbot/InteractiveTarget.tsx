"use client";

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useState,
  useRef,
} from "react";

import clsx from "clsx";

import type {
  GestureType,
  SelectableElementId,
  SelectionMode,
} from "@/lib/projects/types";

type InteractiveTargetProps = {
  elementId: SelectableElementId;
  label: string;
  className?: string;
  style?: CSSProperties;
  selectionMode?: SelectionMode;
  isSelected?: boolean;
  capabilities?: {
    chatEditable?: boolean;
    actionEligible?: boolean;
  };
  gestures?: GestureType[];
  onGesture: (elementId: SelectableElementId, gesture: GestureType) => boolean;
  onPickElement?: (elementId: SelectableElementId) => void;
  onTapFallback?: () => void;
  children: ReactNode;
};

export function InteractiveTarget({
  elementId,
  label,
  className,
  style,
  selectionMode = "none",
  isSelected = false,
  gestures = ["tap", "doubleTap", "longPress"],
  capabilities,
  onGesture,
  onPickElement,
  onTapFallback,
  children,
}: InteractiveTargetProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const tapTimeoutRef = useRef<number | null>(null);
  const longPressTimeoutRef = useRef<number | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const pointerStateRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    longPressTriggered: false,
  });

  useEffect(() => {
    return () => {
      if (tapTimeoutRef.current) window.clearTimeout(tapTimeoutRef.current);
      if (longPressTimeoutRef.current) window.clearTimeout(longPressTimeoutRef.current);
    };
  }, []);

  function clearLongPressTimer() {
    if (longPressTimeoutRef.current) {
      window.clearTimeout(longPressTimeoutRef.current);
      longPressTimeoutRef.current = null;
    }
  }

  function handleGesture(gesture: GestureType) {
    const handled = onGesture(elementId, gesture);
    if (!handled && gesture === "tap") {
      onTapFallback?.();
    }
  }

  function syncHoverState(target: EventTarget | null) {
    const root = rootRef.current;
    if (!root || !(target instanceof Element)) {
      setIsHovered(false);
      return;
    }

    const closestTarget = target.closest<HTMLElement>("[data-interactive-target-id]");
    setIsHovered(closestTarget === root);
  }

  const isSelectableInCurrentMode =
    selectionMode === "chat"
      ? Boolean(capabilities?.chatEditable)
      : selectionMode === "action"
        ? Boolean(capabilities?.actionEligible)
        : false;
  const showHoverSelectionChrome =
    selectionMode !== "none" && isSelectableInCurrentMode && isHovered;
  const showSelectionOutline = isSelected || showHoverSelectionChrome;
  const selectionColor =
    selectionMode === "chat"
      ? "#2b7cff"
      : selectionMode === "action" || (selectionMode === "none" && capabilities?.actionEligible)
        ? "#16adfd"
        : "#2b7cff";
  const outlineStyle = isSelected ? "solid" : "dashed";
  const badgeLabel = selectionMode === "chat" || capabilities?.chatEditable ? "div" : label;

  return (
    <div
      ref={rootRef}
      data-interactive-target-id={elementId}
      role={selectionMode === "none" ? "button" : undefined}
      tabIndex={selectionMode === "none" ? 0 : undefined}
      aria-label={label}
      className={clsx(
        "relative block text-left transition-transform overflow-visible",
        selectionMode === "none"
          ? "cursor-pointer"
          : isSelectableInCurrentMode
            ? "cursor-crosshair"
            : "cursor-default",
        className,
      )}
      style={
        style
          ? {
              ...style,
              overflow: "visible",
            }
          : { overflow: "visible" }
      }
      onClick={(event) => {
        if (selectionMode === "none") return;
        if (!(event.target instanceof Element)) return;

        const closestTarget = event.target.closest<HTMLElement>(
          "[data-interactive-target-id]",
        );
        if (closestTarget !== rootRef.current) {
          return;
        }

        if (!isSelectableInCurrentMode) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        onPickElement?.(elementId);
      }}
      onKeyDown={(event) => {
        if (selectionMode !== "none") return;
        if (event.target !== event.currentTarget) return;

        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleGesture("tap");
        }
      }}
      onPointerOverCapture={(event) => syncHoverState(event.target)}
      onPointerMoveCapture={(event) => syncHoverState(event.target)}
      onPointerOutCapture={(event) => {
        const root = rootRef.current;
        if (!root) {
          setIsHovered(false);
          return;
        }

        if (!(event.relatedTarget instanceof Node) || !root.contains(event.relatedTarget)) {
          setIsHovered(false);
        }
      }}
      onPointerDown={(event) => {
        if (selectionMode !== "none") return;

        pointerStateRef.current = {
          active: true,
          startX: event.clientX,
          startY: event.clientY,
          longPressTriggered: false,
        };

        if (gestures.includes("longPress")) {
          longPressTimeoutRef.current = window.setTimeout(() => {
            pointerStateRef.current.longPressTriggered = true;
            handleGesture("longPress");
          }, 450);
        }
      }}
      onPointerMove={(event) => {
        if (selectionMode !== "none" || !pointerStateRef.current.active) return;

        const deltaX = Math.abs(event.clientX - pointerStateRef.current.startX);
        const deltaY = Math.abs(event.clientY - pointerStateRef.current.startY);

        if (deltaX > 10 || deltaY > 10) {
          clearLongPressTimer();
        }
      }}
      onPointerCancel={() => {
        pointerStateRef.current.active = false;
        clearLongPressTimer();
      }}
      onPointerUp={(event) => {
        if (selectionMode !== "none" || !pointerStateRef.current.active) return;

        pointerStateRef.current.active = false;
        clearLongPressTimer();

        if (pointerStateRef.current.longPressTriggered) {
          pointerStateRef.current.longPressTriggered = false;
          return;
        }

        const deltaX = event.clientX - pointerStateRef.current.startX;
        const deltaY = event.clientY - pointerStateRef.current.startY;
        const hasHorizontalSwipe =
          Math.abs(deltaX) > 42 && Math.abs(deltaX) > Math.abs(deltaY) + 12;

        if (hasHorizontalSwipe) {
          if (deltaX < 0 && gestures.includes("swipeLeft")) {
            handleGesture("swipeLeft");
            return;
          }

          if (deltaX > 0 && gestures.includes("swipeRight")) {
            handleGesture("swipeRight");
            return;
          }
        }

        if (tapTimeoutRef.current && gestures.includes("doubleTap")) {
          window.clearTimeout(tapTimeoutRef.current);
          tapTimeoutRef.current = null;
          handleGesture("doubleTap");
          return;
        }

        tapTimeoutRef.current = window.setTimeout(() => {
          tapTimeoutRef.current = null;
          handleGesture("tap");
        }, 250);
      }}
    >
      {showSelectionOutline ? (
        <div className="pointer-events-none absolute left-2 top-0 z-30 -translate-y-1/2">
          <div
            className="rounded-[8px] px-2 py-1 text-[11px] font-semibold leading-none text-white"
            style={{ backgroundColor: selectionColor }}
          >
            {badgeLabel}
          </div>
        </div>
      ) : null}
      {showSelectionOutline ? (
        <div
          className="pointer-events-none absolute inset-0 z-20 border-2 border-dashed"
          style={{
            borderRadius: "inherit",
            borderColor: selectionColor,
            borderStyle: outlineStyle,
          }}
        />
      ) : null}
      <div
        className="relative h-full w-full"
        style={{ borderRadius: "inherit", overflow: "hidden" }}
      >
        {children}
      </div>
    </div>
  );
}
