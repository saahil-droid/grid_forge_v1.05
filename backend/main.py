from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from math import floor

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Item(BaseModel):
    id: str
    label: str | None = None
    bin_w: int = Field(ge=1, le=8)
    bin_d: int = Field(ge=1, le=8)
    quantity: int = Field(default=1, ge=1, le=20)

class LayoutRequest(BaseModel):
    width_mm: float = Field(gt=0)
    depth_mm: float = Field(gt=0)
    height_mm: float = Field(gt=0)
    items: list[Item]

@app.get("/api/health")
def health():
    return {"status": "ok"}

@app.post("/api/layout")
def layout(payload: LayoutRequest):
    cols = floor(payload.width_mm / 42)
    rows = floor(payload.depth_mm / 42)
    cols = max(cols, 0)
    rows = max(rows, 0)

    placed_bins = pack_items(cols, rows, payload.items)
    total_cells = cols * rows
    occupied_cells = sum(bin_item["bin_w"] * bin_item["bin_d"] for bin_item in placed_bins)
    coverage_pct = (occupied_cells / total_cells * 100) if total_cells else 0

    return {
        "grid_cols": cols,
        "grid_rows": rows,
        "placed_bins": placed_bins,
        "coverage_pct": coverage_pct,
    }


def pack_items(grid_cols: int, grid_rows: int, items: list[Item]) -> list[dict]:
    if grid_cols <= 0 or grid_rows <= 0:
        return []

    occupancy = [[False for _ in range(grid_cols)] for _ in range(grid_rows)]
    expanded_items: list[Item] = []
    for item in items:
        expanded_items.extend([item] * item.quantity)
    sorted_items = sorted(expanded_items, key=lambda item: item.bin_w * item.bin_d, reverse=True)
    placed: list[dict] = []

    for item in sorted_items:
        placed_item = False
        for row in range(grid_rows):
            if placed_item:
                break
            for col in range(grid_cols):
                if can_place(occupancy, grid_cols, grid_rows, col, row, item.bin_w, item.bin_d):
                    mark_occupied(occupancy, col, row, item.bin_w, item.bin_d)
                    placed.append(
                        {
                            "item_id": item.id,
                            "label": item.label or item.id.replace("_", " ").title(),
                            "col": col,
                            "row": row,
                            "bin_w": item.bin_w,
                            "bin_d": item.bin_d,
                        }
                    )
                    placed_item = True
                    break

    return placed


def can_place(
    occupancy: list[list[bool]],
    grid_cols: int,
    grid_rows: int,
    col: int,
    row: int,
    bin_w: int,
    bin_d: int,
) -> bool:
    if col + bin_w > grid_cols or row + bin_d > grid_rows:
        return False

    for r in range(row, row + bin_d):
        for c in range(col, col + bin_w):
            if occupancy[r][c]:
                return False
    return True


def mark_occupied(occupancy: list[list[bool]], col: int, row: int, bin_w: int, bin_d: int) -> None:
    for r in range(row, row + bin_d):
        for c in range(col, col + bin_w):
            occupancy[r][c] = True
