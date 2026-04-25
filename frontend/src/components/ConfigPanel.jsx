import ItemChip from "./ItemChip";

export default function ConfigPanel({
  form,
  onFormChange,
  items,
  selectedItems,
  itemQuantities,
  unitMm,
  onToggleItem,
  onChangeItemQuantity,
  onChangeItemSize,
  onAddCustomItem,
  onUpdateCustomItemLabel,
  onRemoveCustomItem,
  onGenerate,
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="mb-4 text-lg font-semibold">Configure</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <input className="rounded border p-2" type="number" value={form.width_mm} onChange={(e)=>onFormChange("width_mm", Number(e.target.value))} />
        <input className="rounded border p-2" type="number" value={form.depth_mm} onChange={(e)=>onFormChange("depth_mm", Number(e.target.value))} />
        <input className="rounded border p-2" type="number" value={form.height_mm} onChange={(e)=>onFormChange("height_mm", Number(e.target.value))} />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        {items.map((item) => (
          <ItemChip
            key={item.id}
            item={item}
            selected={selectedItems.includes(item.id)}
            quantity={itemQuantities[item.id] || 1}
            onToggle={onToggleItem}
            onChangeQuantity={onChangeItemQuantity}
            onChangeSize={onChangeItemSize}
            onChangeCustomLabel={onUpdateCustomItemLabel}
            onRemoveCustomItem={onRemoveCustomItem}
            unitMm={unitMm}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between rounded border border-slate-200 bg-slate-50 px-3 py-2">
        <span className="text-sm text-slate-700">Custom item</span>
        <button
          type="button"
          className="rounded border border-slate-300 px-2 py-1 text-sm"
          onClick={onAddCustomItem}
        >
          +
        </button>
      </div>
      <button onClick={onGenerate} className="mt-4 rounded bg-[#378ADD] px-4 py-2 text-white">Generate layout</button>
    </div>
  );
}
