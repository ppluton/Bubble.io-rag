"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent, type WheelEvent } from "react";
import mermaid from "mermaid";
import { Spinner } from "./spinner";

let mermaidInitialized = false;
let diagramCounter = 0;

function initMermaid() {
  if (mermaidInitialized) return;
  mermaid.initialize({
    startOnLoad: false,
    theme: "base",
    themeVariables: {
      primaryColor: "#3b82f6",
      primaryTextColor: "#ffffff",
      primaryBorderColor: "#2563eb",
      secondaryColor: "#8b5cf6",
      secondaryTextColor: "#ffffff",
      secondaryBorderColor: "#7c3aed",
      tertiaryColor: "#f0f9ff",
      tertiaryTextColor: "#1e3a5f",
      tertiaryBorderColor: "#bfdbfe",
      lineColor: "#64748b",
      textColor: "#334155",
      mainBkg: "#3b82f6",
      nodeBorder: "#2563eb",
      clusterBkg: "#f0f9ff",
      clusterBorder: "#bfdbfe",
      titleColor: "#1e293b",
      edgeLabelBackground: "#ffffff",
      nodeTextColor: "#ffffff",
    },
    fontFamily: "system-ui, -apple-system, sans-serif",
    flowchart: { htmlLabels: true, curve: "basis", padding: 16 },
    sequence: { actorMargin: 80, mirrorActors: false },
  });
  mermaidInitialized = true;
}

type DiagramState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "success"; svg: string };

interface MermaidDiagramProps {
  chart: string;
}

export function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const [state, setState] = useState<DiagramState>({ status: "loading" });
  const [isExpanded, setIsExpanded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);
  const expandedDiagramRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  } | null>(null);

  useEffect(() => {
    if (!chart.trim()) return;
    let cancelled = false;

    initMermaid();
    const id = `mermaid-${diagramCounter++}`;

    mermaid
      .render(id, chart.trim())
      .then(({ svg }) => {
        if (!cancelled) setState({ status: "success", svg });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });

    return () => { cancelled = true; };
  }, [chart]);

  useEffect(() => {
    if (!isExpanded) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsExpanded(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isExpanded]);

  const getSvgMetrics = useCallback(() => {
    const svg = expandedDiagramRef.current?.querySelector("svg");
    if (!svg) return null;

    const viewBox = svg.viewBox?.baseVal;
    const baseWidth =
      viewBox && viewBox.width > 0
        ? viewBox.width
        : Number(svg.getAttribute("width")) || svg.getBoundingClientRect().width || 1;
    const baseHeight =
      viewBox && viewBox.height > 0
        ? viewBox.height
        : Number(svg.getAttribute("height")) || svg.getBoundingClientRect().height || 1;

    return { svg, baseWidth, baseHeight };
  }, []);

  const applyZoom = useCallback((nextZoom: number) => {
    const metrics = getSvgMetrics();
    if (!metrics) return;

    const clampedZoom = Math.min(4, Math.max(0.4, nextZoom));
    metrics.svg.style.width = `${metrics.baseWidth * clampedZoom}px`;
    metrics.svg.style.height = `${metrics.baseHeight * clampedZoom}px`;
    metrics.svg.style.maxWidth = "none";
    setZoom(clampedZoom);
  }, [getSvgMetrics]);

  const fitToViewport = useCallback(() => {
    const metrics = getSvgMetrics();
    const viewport = viewportRef.current;
    if (!metrics || !viewport) return;

    const availableWidth = Math.max(viewport.clientWidth - 48, 320);
    const availableHeight = Math.max(viewport.clientHeight - 48, 240);
    const widthRatio = availableWidth / metrics.baseWidth;
    const heightRatio = availableHeight / metrics.baseHeight;
    const nextFitZoom = Math.min(3, Math.max(0.6, Math.min(widthRatio, heightRatio)));

    applyZoom(nextFitZoom);
  }, [applyZoom, getSvgMetrics]);

  const centerViewport = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    viewport.scrollLeft = Math.max(0, (viewport.scrollWidth - viewport.clientWidth) / 2);
    viewport.scrollTop = Math.max(0, (viewport.scrollHeight - viewport.clientHeight) / 2);
  }, []);

  useEffect(() => {
    if (!isExpanded || state.status !== "success") return;

    const frame = requestAnimationFrame(() => {
      fitToViewport();
      requestAnimationFrame(() => {
        centerViewport();
      });
    });

    function handleResize() {
      fitToViewport();
    }

    window.addEventListener("resize", handleResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", handleResize);
    };
  }, [centerViewport, fitToViewport, isExpanded, state.status]);

  function handleViewportMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    dragStateRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: viewport.scrollLeft,
      scrollTop: viewport.scrollTop,
    };
    setIsDragging(true);
  }

  function handleViewportMouseMove(event: MouseEvent<HTMLDivElement>) {
    const viewport = viewportRef.current;
    const dragState = dragStateRef.current;
    if (!viewport || !dragState) return;

    event.preventDefault();
    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;
    viewport.scrollLeft = dragState.scrollLeft - dx;
    viewport.scrollTop = dragState.scrollTop - dy;
  }

  function handleViewportMouseUp() {
    dragStateRef.current = null;
    setIsDragging(false);
  }

  function handleViewportWheel(event: WheelEvent<HTMLDivElement>) {
    if (!isExpanded) return;

    event.preventDefault();
    const nextZoom = zoom + (event.deltaY < 0 ? 0.12 : -0.12);
    applyZoom(nextZoom);
  }

  if (state.status === "error") {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
        <p className="font-medium">Erreur de diagramme</p>
        <pre className="mt-2 overflow-x-auto text-xs opacity-70">{chart}</pre>
      </div>
    );
  }

  if (state.status === "loading") {
    return (
      <div className="flex items-center justify-center rounded-xl border border-gray-200 bg-gray-50 p-8">
        <Spinner />
      </div>
    );
  }

  return (
    <>
      <div className="my-3 rounded-2xl border border-[var(--color-border)] bg-gradient-to-br from-slate-50 to-blue-50/30 p-3 shadow-[0_12px_28px_rgba(26,74,132,0.08)] sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="font-mono-ui text-[11px] uppercase tracking-[0.16em] text-[var(--color-text-faint)]">
            Diagram
          </span>
          <button
            type="button"
            onClick={() => setIsExpanded(true)}
            className="premium-button rounded-full border border-[var(--color-border)] bg-white/80 px-3 py-1.5 text-xs font-medium text-[var(--color-text-soft)]"
          >
            Expand
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded(true)}
          className="diagram-preview block w-full overflow-x-auto rounded-[18px] bg-white/60 p-2 text-left sm:p-3"
          aria-label="Open diagram in large view"
        >
          <div
            className="flex min-h-[180px] justify-center [&_svg]:max-w-full"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG is from mermaid (controlled input)
            dangerouslySetInnerHTML={{ __html: state.svg }}
          />
        </button>
      </div>

      {isExpanded && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6">
          <button
            type="button"
            aria-label="Close expanded diagram"
            onClick={() => setIsExpanded(false)}
            className="absolute inset-0 bg-[rgba(9,26,46,0.58)] backdrop-blur-sm"
          />

          <div className="premium-shell relative flex h-[min(94vh,1200px)] w-full max-w-[min(96vw,1800px)] flex-col overflow-hidden rounded-[28px]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--color-border)] px-4 py-3 sm:px-5">
              <div>
                <p className="font-mono-ui text-[11px] uppercase tracking-[0.16em] text-[var(--color-text-faint)]">
                  Expanded diagram
                </p>
                <p className="mt-1 text-sm text-[var(--color-text-soft)]">
                  Drag to pan, use the mouse wheel to zoom, or press Esc to close.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyZoom(zoom - 0.2)}
                  className="premium-button rounded-full border border-[var(--color-border)] bg-white/80 px-3 py-1.5 text-sm text-[var(--color-text-soft)]"
                >
                  -
                </button>
                <button
                  type="button"
                  onClick={fitToViewport}
                  className="premium-button rounded-full border border-[var(--color-border)] bg-white/80 px-3 py-1.5 text-sm text-[var(--color-text-soft)]"
                >
                  Fit
                </button>
                <button
                  type="button"
                  onClick={() => applyZoom(1)}
                  className="premium-button rounded-full border border-[var(--color-border)] bg-white/80 px-3 py-1.5 text-sm text-[var(--color-text-soft)]"
                >
                  100%
                </button>
                <button
                  type="button"
                  onClick={() => applyZoom(zoom + 0.2)}
                  className="premium-button rounded-full border border-[var(--color-border)] bg-white/80 px-3 py-1.5 text-sm text-[var(--color-text-soft)]"
                >
                  +
                </button>
                <span className="font-mono-ui rounded-full bg-[var(--color-primary-soft)] px-3 py-1.5 text-[11px] text-[var(--color-primary-strong)]">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  className="premium-button rounded-full border border-[var(--color-border)] bg-white/80 px-3 py-1.5 text-sm text-[var(--color-text-soft)]"
                >
                  Close
                </button>
              </div>
            </div>

            <div
              ref={viewportRef}
              className={`overflow-auto p-3 sm:p-5 ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
              onMouseDown={handleViewportMouseDown}
              onMouseMove={handleViewportMouseMove}
              onMouseUp={handleViewportMouseUp}
              onMouseLeave={handleViewportMouseUp}
              onWheel={handleViewportWheel}
            >
              <div
                ref={expandedDiagramRef}
                className="diagram-expanded flex min-h-full min-w-max items-start justify-center rounded-[22px] bg-white/72 p-3 sm:p-6"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG is from mermaid (controlled input)
                dangerouslySetInnerHTML={{ __html: state.svg }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
