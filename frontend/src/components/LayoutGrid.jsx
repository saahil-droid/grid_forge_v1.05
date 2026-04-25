import { useEffect, useMemo, useRef, useState } from "react";

function getBinColors(w, d) {
  if (w === 1 && d === 1) {
    return { fill: "#B5D4F4", text: "#0C447C" };
  }
  if ((w === 1 && d === 2) || (w === 2 && d === 1)) {
    return { fill: "#378ADD", text: "#FFFFFF" };
  }
  return { fill: "#0C447C", text: "#FFFFFF" };
}

function getFittedFontSize(label, binWidthPx, binHeightPx) {
  let size = 11;
  const minSize = 6;
  const horizontalPadding = 6;
  const verticalPadding = 4;
  const estimatedCharWidthFactor = 0.58;

  while (
    size > minSize &&
    (label.length * size * estimatedCharWidthFactor > binWidthPx - horizontalPadding ||
      size > binHeightPx - verticalPadding)
  ) {
    size -= 0.5;
  }

  return Math.max(size, minSize);
}

export default function LayoutGrid({ layout, onMoveBin }) {
  if (!layout) return null;
  const { grid_cols, grid_rows, placed_bins } = layout;
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });
  const [dragState, setDragState] = useState(null);

  useEffect(() => {
    if (!containerRef.current) return undefined;

    const updateSize = () => {
      if (!containerRef.current) return;
      setContainerSize({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(containerRef.current);
    window.addEventListener("resize", updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  const { cellSize, gridWidth, gridHeight } = useMemo(() => {
    const safeCols = Math.max(1, grid_cols);
    const safeRows = Math.max(1, grid_rows);
    const width = Math.max(1, containerSize.width);
    const height = Math.max(1, containerSize.height);
    const computedCell = Math.min(width / safeCols, height / safeRows);
    return {
      cellSize: computedCell,
      gridWidth: computedCell * safeCols,
      gridHeight: computedCell * safeRows,
    };
  }, [containerSize.height, containerSize.width, grid_cols, grid_rows]);

  const hoverTarget = useMemo(() => {
    if (!dragState) return null;
    const col = Math.floor(dragState.mouseX / cellSize);
    const row = Math.floor(dragState.mouseY / cellSize);
    if (col < 0 || row < 0 || col >= grid_cols || row >= grid_rows) return null;

    const valid = canPlaceBinAt(placed_bins, dragState.binIndex, col, row, grid_cols, grid_rows);
    return { col, row, valid, bin_w: dragState.bin.bin_w, bin_d: dragState.bin.bin_d };
  }, [cellSize, dragState, grid_cols, grid_rows, placed_bins]);

  const onMouseDownBin = (event, bin, binIndex) => {
    event.preventDefault();
    setDragState({ binIndex, bin, mouseX: bin.col * cellSize, mouseY: bin.row * cellSize });
  };

  const onMouseMoveSvg = (event) => {
    if (!dragState || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const nextX = ((event.clientX - rect.left) / rect.width) * gridWidth;
    const nextY = ((event.clientY - rect.top) / rect.height) * gridHeight;
    setDragState((prev) => (prev ? { ...prev, mouseX: nextX, mouseY: nextY } : prev));
  };

  const onMouseUpSvg = () => {
    if (!dragState) return;
    if (hoverTarget?.valid) {
      onMoveBin(dragState.binIndex, hoverTarget.col, hoverTarget.row);
    }
    setDragState(null);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div ref={containerRef} className="h-[520px] w-full overflow-auto">
      <svg
        ref={svgRef}
        width={gridWidth}
        height={gridHeight}
        viewBox={`0 0 ${gridWidth} ${gridHeight}`}
        onMouseMove={onMouseMoveSvg}
        onMouseUp={onMouseUpSvg}
        onMouseLeave={onMouseUpSvg}
      >
        {Array.from({length:grid_rows}).map((_,r)=>
          Array.from({length:grid_cols}).map((__,c)=>
            <rect
              key={`${c}-${r}`}
              x={c * cellSize}
              y={r * cellSize}
              width={cellSize}
              height={cellSize}
              fill="#F1EFE8"
              stroke="#cbd5e1"
            />
          )
        )}
        {placed_bins.map((b,i)=>(
          <g key={i}>
            <rect
              x={b.col * cellSize}
              y={b.row * cellSize}
              width={b.bin_w * cellSize}
              height={b.bin_d * cellSize}
              fill={getBinColors(b.bin_w, b.bin_d).fill}
              stroke="#0f172a"
              style={{ cursor: "grab" }}
              onMouseDown={(event) => onMouseDownBin(event, b, i)}
            />
            <text
              x={b.col * cellSize + (b.bin_w * cellSize) / 2}
              y={b.row * cellSize + (b.bin_d * cellSize) / 2}
              fontSize={getFittedFontSize(b.label, b.bin_w * cellSize, b.bin_d * cellSize)}
              fill={getBinColors(b.bin_w, b.bin_d).text}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {b.label}
            </text>
          </g>
        ))}
        {dragState && hoverTarget ? (
          <rect
            x={hoverTarget.col * cellSize}
            y={hoverTarget.row * cellSize}
            width={hoverTarget.bin_w * cellSize}
            height={hoverTarget.bin_d * cellSize}
            fill={hoverTarget.valid ? "rgba(34, 197, 94, 0.25)" : "rgba(239, 68, 68, 0.25)"}
            stroke={hoverTarget.valid ? "#22c55e" : "#ef4444"}
            strokeDasharray="4 3"
            pointerEvents="none"
          />
        ) : null}
      </svg>
      </div>
    </div>
  );
}

function canPlaceBinAt(placedBins, activeIndex, col, row, gridCols, gridRows) {
  const active = placedBins[activeIndex];
  if (!active) return false;
  if (col + active.bin_w > gridCols || row + active.bin_d > gridRows) {
    return false;
  }

  for (let r = row; r < row + active.bin_d; r += 1) {
    for (let c = col; c < col + active.bin_w; c += 1) {
      for (let i = 0; i < placedBins.length; i += 1) {
        if (i === activeIndex) continue;
        const bin = placedBins[i];
        const inside = c >= bin.col && c < bin.col + bin.bin_w && r >= bin.row && r < bin.row + bin.bin_d;
        if (inside) return false;
      }
    }
  }
  return true;
}
