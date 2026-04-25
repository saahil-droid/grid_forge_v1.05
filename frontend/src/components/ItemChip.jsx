export default function ItemChip({
  item,
  selected,
  quantity = 1,
  onToggle,
  onChangeQuantity,
  onChangeSize,
  onChangeCustomLabel,
  onRemoveCustomItem,
  unitMm = 42,
}) {
  const iconPrefix = item.icon && !/^\?+$/.test(item.icon) ? `${item.icon} ` : "";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onToggle(item.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle(item.id);
        }
      }}
      className={`rounded-lg border px-3 py-2 text-left ${
        selected ? "border-blue-500 bg-blue-50" : "border-slate-200 bg-white"
      }`}
      aria-pressed={selected}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="text-sm font-medium">{iconPrefix}{item.label} {item.bin_w}×{item.bin_d}</div>
        {item.isCustom ? (
          <button
            type="button"
            className="rounded border border-slate-300 px-1 text-xs text-slate-600"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveCustomItem(item.id);
            }}
          >
            x
          </button>
        ) : null}
      </div>
      {selected ? (
        <div className="mt-2 flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="rounded border border-slate-300 px-2 py-0.5 text-xs"
            onClick={() => onChangeQuantity(item.id, -1)}
          >
            -
          </button>
          <span className="min-w-6 text-center text-xs">{quantity}</span>
          <button
            type="button"
            className="rounded border border-slate-300 px-2 py-0.5 text-xs"
            onClick={() => onChangeQuantity(item.id, 1)}
          >
            +
          </button>
          <input
            type="number"
            min="1"
            max="8"
            value={item.bin_w}
            className="w-10 rounded border border-slate-300 px-1 py-0.5 text-xs"
            onChange={(e) => onChangeSize(item.id, "bin_w", Number(e.target.value))}
          />
          <span className="text-xs text-slate-500">×</span>
          <input
            type="number"
            min="1"
            max="8"
            value={item.bin_d}
            className="w-10 rounded border border-slate-300 px-1 py-0.5 text-xs"
            onChange={(e) => onChangeSize(item.id, "bin_d", Number(e.target.value))}
          />
          <span className="text-xs text-slate-400">
            {item.bin_w}×{item.bin_d} = {item.bin_w * unitMm} × {item.bin_d * unitMm}mm
          </span>
        </div>
      ) : null}
      {selected && item.isCustom ? (
        <input
          type="text"
          value={item.label}
          className="mt-2 w-full rounded border border-slate-300 px-2 py-1 text-xs"
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => onChangeCustomLabel(item.id, e.target.value)}
        />
      ) : null}
    </div>
  );
}
