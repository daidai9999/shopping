import { describe, expect, it } from "vitest";

import { deductStockEntriesByFifo, type FifoStockEntryInput } from "../../shared/rules";

function stockEntry(overrides: Partial<FifoStockEntryInput>): FifoStockEntryInput {
  return {
    id: "stockEntries-1",
    entryDate: "2026-05-01T10:00:00.000Z",
    quantity: 5,
    estimatedRemainingQuantity: 5,
    ...overrides
  };
}

describe("FIFO stock entry deduction rules", () => {
  it("deducts from a single stock entry", () => {
    const result = deductStockEntriesByFifo([stockEntry({})], 2);

    expect(result).toEqual({
      ok: true,
      requestedQuantity: 2,
      totalAvailableQuantity: 5,
      deductions: [
        {
          stockEntryId: "stockEntries-1",
          quantityDeducted: 2
        }
      ],
      stockEntries: [
        {
          id: "stockEntries-1",
          entryDate: "2026-05-01T10:00:00.000Z",
          quantity: 5,
          estimatedRemainingQuantity: 5,
          estimatedRemainingQuantityAfterDeduction: 3
        }
      ]
    });
  });

  it("deducts earliest stock entries first", () => {
    const result = deductStockEntriesByFifo(
      [
        stockEntry({
          id: "stockEntries-new",
          entryDate: "2026-05-03T10:00:00.000Z",
          quantity: 5,
          estimatedRemainingQuantity: 5
        }),
        stockEntry({
          id: "stockEntries-old",
          entryDate: "2026-05-01T10:00:00.000Z",
          quantity: 4,
          estimatedRemainingQuantity: 4
        })
      ],
      3
    );

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.deductions).toEqual([
      {
        stockEntryId: "stockEntries-old",
        quantityDeducted: 3
      }
    ]);
    expect(result.stockEntries).toEqual([
      {
        id: "stockEntries-new",
        entryDate: "2026-05-03T10:00:00.000Z",
        quantity: 5,
        estimatedRemainingQuantity: 5,
        estimatedRemainingQuantityAfterDeduction: 5
      },
      {
        id: "stockEntries-old",
        entryDate: "2026-05-01T10:00:00.000Z",
        quantity: 4,
        estimatedRemainingQuantity: 4,
        estimatedRemainingQuantityAfterDeduction: 1
      }
    ]);
  });

  it("deducts correctly across multiple stock entries", () => {
    const result = deductStockEntriesByFifo(
      [
        stockEntry({
          id: "stockEntries-1",
          entryDate: "2026-05-01T10:00:00.000Z",
          quantity: 2,
          estimatedRemainingQuantity: 2
        }),
        stockEntry({
          id: "stockEntries-2",
          entryDate: "2026-05-02T10:00:00.000Z",
          quantity: 3,
          estimatedRemainingQuantity: 3
        }),
        stockEntry({
          id: "stockEntries-3",
          entryDate: "2026-05-03T10:00:00.000Z",
          quantity: 4,
          estimatedRemainingQuantity: 4
        })
      ],
      6
    );

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.deductions).toEqual([
      {
        stockEntryId: "stockEntries-1",
        quantityDeducted: 2
      },
      {
        stockEntryId: "stockEntries-2",
        quantityDeducted: 3
      },
      {
        stockEntryId: "stockEntries-3",
        quantityDeducted: 1
      }
    ]);
    expect(
      result.stockEntries.map((entry) => entry.estimatedRemainingQuantityAfterDeduction)
    ).toEqual([0, 0, 3]);
  });

  it("returns failure when deduction quantity exceeds available stock", () => {
    const result = deductStockEntriesByFifo(
      [
        stockEntry({
          id: "stockEntries-1",
          quantity: 2,
          estimatedRemainingQuantity: 2
        }),
        stockEntry({
          id: "stockEntries-2",
          quantity: 3,
          estimatedRemainingQuantity: 1
        })
      ],
      4
    );

    expect(result).toEqual({
      ok: false,
      reason: "insufficient_stock",
      requestedQuantity: 4,
      totalAvailableQuantity: 3,
      stockEntries: [
        {
          id: "stockEntries-1",
          entryDate: "2026-05-01T10:00:00.000Z",
          quantity: 2,
          estimatedRemainingQuantity: 2,
          estimatedRemainingQuantityAfterDeduction: 2
        },
        {
          id: "stockEntries-2",
          entryDate: "2026-05-01T10:00:00.000Z",
          quantity: 3,
          estimatedRemainingQuantity: 1,
          estimatedRemainingQuantityAfterDeduction: 1
        }
      ]
    });
  });

  it("does not mutate input stock entries and validates invalid values", () => {
    const entries = [
      stockEntry({
        id: "stockEntries-1",
        quantity: 5,
        estimatedRemainingQuantity: 5
      })
    ];

    deductStockEntriesByFifo(entries, 2);

    expect(entries[0]?.estimatedRemainingQuantity).toBe(5);
    expect(() => deductStockEntriesByFifo(entries, 0)).toThrow(
      "Deduction quantity must be a positive integer."
    );
    expect(() =>
      deductStockEntriesByFifo(
        [
          stockEntry({
            quantity: 1,
            estimatedRemainingQuantity: 2
          })
        ],
        1
      )
    ).toThrow("Stock entry estimated remaining quantity cannot exceed quantity.");
  });
});
