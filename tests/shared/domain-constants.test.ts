import { describe, expect, it } from "vitest";

import { LIST_ITEM_STATUSES, STOCK_MOVEMENT_TYPES, STOCK_STATUSES } from "../../shared/constants";

describe("domain constants", () => {
  it("covers the stock statuses required by P0", () => {
    expect(STOCK_STATUSES).toEqual(["normal", "low_stock", "out_of_stock", "size_broken"]);
  });

  it("covers all inventory-changing operation types", () => {
    expect(STOCK_MOVEMENT_TYPES).toEqual([
      "stock_in",
      "sell_out",
      "owner_exchange_out",
      "customer_return",
      "customer_exchange",
      "stock_adjustment",
      "undo"
    ]);
  });

  it("covers the list item statuses required by P0", () => {
    expect(LIST_ITEM_STATUSES).toEqual(["pending", "packed", "purchased", "exchanged", "skipped"]);
  });
});
