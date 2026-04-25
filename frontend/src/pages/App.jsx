import ConfigPanel from "../components/ConfigPanel";
import LayoutGrid from "../components/LayoutGrid";
import { useLayout } from "../hooks/useLayout";
import { useMemo, useState } from "react";

export default function App() {
  const [showExport, setShowExport] = useState(false);
  const {
    form,
    selectedItems,
    itemQuantities,
    unitMm,
    layout,
    error,
    items,
    toggleItem,
    changeItemQuantity,
    changeItemSize,
    addCustomItem,
    updateCustomItemLabel,
    removeCustomItem,
    updateForm,
    generateLayout,
    moveBin,
  } = useLayout();

  const uniqueBinSummary = useMemo(() => {
    if (!layout?.placed_bins?.length) return [];
    const map = new Map();
    layout.placed_bins.forEach((bin) => {
      const key = `${bin.bin_w}x${bin.bin_d}`;
      map.set(key, {
        key,
        bin_w: bin.bin_w,
        bin_d: bin.bin_d,
        quantity: (map.get(key)?.quantity || 0) + 1,
      });
    });
    return Array.from(map.values()).sort((a, b) => b.bin_w * b.bin_d - a.bin_w * a.bin_d);
  }, [layout]);

  const totalVolumeMm3 = useMemo(
    () =>
      (layout?.placed_bins || []).reduce(
        (acc, bin) => acc + bin.bin_w * unitMm * bin.bin_d * unitMm * form.height_mm,
        0
      ),
    [form.height_mm, layout, unitMm]
  );

  const estimatedPrintHours = useMemo(() => {
    const rateMm3PerHour = 50000;
    return totalVolumeMm3 > 0 ? totalVolumeMm3 / rateMm3PerHour : 0;
  }, [totalVolumeMm3]);

  const selectedSummary = useMemo(
    () =>
      items
        .filter((item) => selectedItems.includes(item.id))
        .map((item) => `${item.label} ×${itemQuantities[item.id] || 1}`)
        .join(", "),
    [itemQuantities, items, selectedItems]
  );

  const printListLines = useMemo(() => {
    if (!layout) return [];
    const bins = uniqueBinSummary.map(
      (entry) =>
        `${entry.quantity}× Gridfinity ${entry.bin_w}×${entry.bin_d} bin (${entry.bin_w * unitMm} × ${
          entry.bin_d * unitMm
        }mm)`
    );
    return [...bins, `1× Gridfinity baseplate - ${layout.grid_cols}×${layout.grid_rows}`];
  }, [layout, uniqueBinSummary, unitMm]);

  const copyPrintList = async () => {
    await navigator.clipboard.writeText(printListLines.join("\n"));
  };

  const copyLayoutSummary = async () => {
    if (!layout) return;
    const text = `GridForge layout: ${layout.grid_cols}×${layout.grid_rows} baseplate | ${
      layout.placed_bins.length
    } bins | ${layout.coverage_pct.toFixed(1)}% coverage\nStoring: ${selectedSummary || "No items selected"}`;
    await navigator.clipboard.writeText(text);
  };

  return (
    <main className="mx-auto max-w-6xl p-6">
      <h1 className="mb-1 text-2xl font-semibold">GridForge</h1>
      <p className="mb-6 text-sm text-slate-600">Parametric Gridfinity bin layout generator</p>
      {error ? <p className="mb-4 rounded border border-red-200 bg-red-50 p-2 text-sm text-red-700">{error}</p> : null}
      <ConfigPanel
        form={form}
        onFormChange={updateForm}
        items={items}
        selectedItems={selectedItems}
        itemQuantities={itemQuantities}
        unitMm={unitMm}
        onToggleItem={toggleItem}
        onChangeItemQuantity={changeItemQuantity}
        onChangeItemSize={changeItemSize}
        onAddCustomItem={addCustomItem}
        onUpdateCustomItemLabel={updateCustomItemLabel}
        onRemoveCustomItem={removeCustomItem}
        onGenerate={generateLayout}
      />
      {layout ? (
        <div className="mt-4 space-y-3">
          <div className="text-sm text-slate-700">
            {layout.grid_cols}x{layout.grid_rows} | {layout.placed_bins.length} bins | {layout.coverage_pct.toFixed(1)}% coverage
          </div>
          <LayoutGrid layout={layout} onMoveBin={moveBin} />
          <button
            type="button"
            className="rounded bg-[#378ADD] px-4 py-2 text-white"
            onClick={() => setShowExport(true)}
          >
            Export
          </button>
        </div>
      ) : null}
      {showExport && layout ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-lg font-semibold text-slate-900">Export</h2>

            <div className="mt-4">
              <h3 className="text-sm font-semibold text-slate-800">Print list</h3>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {printListLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>

            <div className="mt-4">
              <h3 className="text-sm font-semibold text-slate-800">Download links</h3>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {uniqueBinSummary.map((entry) => (
                  <li key={`link-${entry.key}`}>
                    <a
                      className="text-blue-700 underline"
                      href="https://www.printables.com/model/417923"
                      target="_blank"
                      rel="noreferrer"
                    >
                      {entry.bin_w}×{entry.bin_d} bin STL (Kennetek Gridfinity Rebuilt)
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    className="text-blue-700 underline"
                    href="https://www.printables.com/model/417923"
                    target="_blank"
                    rel="noreferrer"
                  >
                    baseplate STL (Kennetek Gridfinity Rebuilt)
                  </a>
                </li>
              </ul>
            </div>

            <div className="mt-4 text-sm text-slate-700">
              <h3 className="text-sm font-semibold text-slate-800">Print settings</h3>
              <div className="mt-2 space-y-1">
                <p>Layer height: 0.2mm</p>
                <p>Infill: 15% gyroid</p>
                <p>Walls: 3 perimeters</p>
                <p>Material: PLA or PETG</p>
                <p>Supports: none required</p>
                <p>Estimated print time: {estimatedPrintHours.toFixed(1)} hours</p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className="rounded border border-slate-300 px-3 py-2 text-sm" onClick={copyPrintList}>
                Copy print list
              </button>
              <button
                type="button"
                className="rounded border border-slate-300 px-3 py-2 text-sm"
                onClick={copyLayoutSummary}
              >
                Copy layout summary
              </button>
              <button
                type="button"
                className="ml-auto rounded bg-slate-800 px-3 py-2 text-sm text-white"
                onClick={() => setShowExport(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
