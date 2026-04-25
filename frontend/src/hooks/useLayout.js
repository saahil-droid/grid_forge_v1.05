import { useMemo, useState } from "react";
import { ITEM_LIBRARY } from "../constants/items";

const API_BASE = import.meta.env.VITE_API_BASE || (import.meta.env.DEV ? "http://localhost:8000" : "");
const MAX_BIN_SIZE = 8;
const MIN_BIN_SIZE = 1;
const UNIT_MM = 42;

export function useLayout() {
  const [form, setForm] = useState({ width_mm: 420, depth_mm: 336, height_mm: 40 });
  const [selectedItems, setSelectedItems] = useState(["pens", "screws", "usb_drives"]);
  const [itemQuantities, setItemQuantities] = useState({
    pens: 1,
    screws: 1,
    usb_drives: 1,
  });
  const [itemSizes, setItemSizes] = useState({});
  const [customItems, setCustomItems] = useState([]);
  const [layout, setLayout] = useState(null);
  const [error, setError] = useState("");

  const items = useMemo(
    () =>
      [...ITEM_LIBRARY, ...customItems].map((item) => ({
        ...item,
        bin_w: itemSizes[item.id]?.bin_w ?? item.bin_w,
        bin_d: itemSizes[item.id]?.bin_d ?? item.bin_d,
      })),
    [customItems, itemSizes]
  );

  const chosenItems = useMemo(() => items.filter((i) => selectedItems.includes(i.id)), [items, selectedItems]);

  const toggleItem = (id) =>
    setSelectedItems((prev) => {
      if (prev.includes(id)) {
        setItemQuantities((qty) => {
          const next = { ...qty };
          delete next[id];
          return next;
        });
        return prev.filter((x) => x !== id);
      }
      setItemQuantities((qty) => ({ ...qty, [id]: qty[id] ?? 1 }));
      return [...prev, id];
    });

  const changeItemQuantity = (id, delta) =>
    setItemQuantities((prev) => {
      const current = prev[id] || 1;
      const nextValue = Math.max(1, Math.min(20, current + delta));
      return { ...prev, [id]: nextValue };
    });

  const changeItemSize = (id, axis, value) =>
    setItemSizes((prev) => {
      const item = items.find((candidate) => candidate.id === id);
      const current = prev[id] || { bin_w: item?.bin_w || 1, bin_d: item?.bin_d || 1 };
      const safe = Math.max(MIN_BIN_SIZE, Math.min(MAX_BIN_SIZE, Number(value) || 1));
      return {
        ...prev,
        [id]: {
          ...current,
          [axis]: safe,
        },
      };
    });

  const addCustomItem = () =>
    setCustomItems((prev) => [
      ...prev,
      {
        id: `custom_${Date.now()}_${prev.length}`,
        label: "Custom item",
        icon: "",
        bin_w: 1,
        bin_d: 1,
        isCustom: true,
      },
    ]);

  const updateCustomItemLabel = (id, label) =>
    setCustomItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, label: label || "Custom item" } : item))
    );

  const removeCustomItem = (id) => {
    setCustomItems((prev) => prev.filter((item) => item.id !== id));
    setSelectedItems((prev) => prev.filter((itemId) => itemId !== id));
    setItemQuantities((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setItemSizes((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const updateForm = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const generateLayout = async () => {
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/layout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          items: chosenItems.map((i) => ({
            id: i.id,
            label: i.label,
            bin_w: Math.max(MIN_BIN_SIZE, Math.min(MAX_BIN_SIZE, i.bin_w)),
            bin_d: Math.max(MIN_BIN_SIZE, Math.min(MAX_BIN_SIZE, i.bin_d)),
            quantity: itemQuantities[i.id] || 1,
          }))
        })
      });
      if (!res.ok) throw new Error("Layout request failed");
      setLayout(await res.json());
    } catch (e) {
      setError(e.message);
    }
  };

  const moveBin = (binIndex, targetCol, targetRow) =>
    setLayout((prev) => {
      if (!prev) return prev;
      const nextBins = prev.placed_bins.map((bin, idx) =>
        idx === binIndex ? { ...bin, col: targetCol, row: targetRow } : bin
      );
      const occupiedCells = nextBins.reduce((acc, bin) => acc + bin.bin_w * bin.bin_d, 0);
      const totalCells = prev.grid_cols * prev.grid_rows;
      const coverage = totalCells > 0 ? (occupiedCells / totalCells) * 100 : 0;
      return { ...prev, placed_bins: nextBins, coverage_pct: coverage };
    });

  return {
    form,
    selectedItems,
    itemQuantities,
    itemSizes,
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
    unitMm: UNIT_MM,
  };
}
