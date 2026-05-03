import { describe, expect, it } from "vitest";

import {
  undoLastInventoryOperation,
  type AddResult,
  type CloudCollection,
  type CloudDatabase,
  type CloudImageRefInput,
  type CloudTransaction,
  type InventoryItemRecord,
  type ProductRecord,
  type StockEntryRecord,
  type StockMovementRecord,
  type StoreMemberRecord,
  type SupplierRecord
} from "../../cloudfunctions/product/create-product";

type CollectionName =
  | "storeMembers"
  | "suppliers"
  | "products"
  | "inventoryItems"
  | "stockEntries"
  | "stockMovements"
  | "operationLogs";
type MemoryDocument = Record<string, unknown> & { _id: string };

class MemoryCollection<TDocument extends object> implements CloudCollection<TDocument> {
  constructor(
    private readonly name: CollectionName,
    private readonly collections: Record<CollectionName, MemoryDocument[]>,
    private readonly failAddsFor: Set<CollectionName>
  ) {}

  async add(document: TDocument): Promise<AddResult> {
    if (this.failAddsFor.has(this.name)) {
      throw new Error(`Forced add failure for ${this.name}.`);
    }

    const id = `${this.name}-${this.collections[this.name].length + 1}`;
    this.collections[this.name].push({
      ...(document as Record<string, unknown>),
      _id: id
    });

    return { id };
  }

  doc(id: string) {
    return {
      update: async ({ data }: { data: Partial<TDocument> }) => {
        const document = this.collections[this.name].find((item) => item._id === id);

        if (document) {
          Object.assign(document, data);
          return { stats: { updated: 1 } };
        }

        return { stats: { updated: 0 } };
      }
    };
  }

  where(filter: Record<string, unknown>) {
    const matched = this.collections[this.name].filter((document) =>
      Object.entries(filter).every(([key, value]) => document[key] === value)
    );

    return {
      limit(count: number) {
        return {
          async get() {
            return { data: matched.slice(0, count) as unknown as TDocument[] };
          }
        };
      }
    };
  }
}

class MemoryDatabase implements CloudDatabase {
  readonly collections: Record<CollectionName, MemoryDocument[]>;
  private readonly failAddsFor: Set<CollectionName>;

  constructor(
    initial?: Partial<Record<CollectionName, MemoryDocument[]>>,
    failAddsFor: CollectionName[] = []
  ) {
    this.collections = {
      storeMembers: initial?.storeMembers ?? [],
      suppliers: initial?.suppliers ?? [],
      products: initial?.products ?? [],
      inventoryItems: initial?.inventoryItems ?? [],
      stockEntries: initial?.stockEntries ?? [],
      stockMovements: initial?.stockMovements ?? [],
      operationLogs: initial?.operationLogs ?? []
    };
    this.failAddsFor = new Set(failAddsFor);
  }

  collection<TDocument extends object>(name: string): CloudCollection<TDocument> {
    return new MemoryCollection(name as CollectionName, this.collections, this.failAddsFor);
  }

  async runTransaction<TResult>(
    runner: (transaction: CloudTransaction) => Promise<TResult>
  ): Promise<TResult> {
    const snapshot = cloneCollections(this.collections);

    try {
      return await runner(this);
    } catch (error) {
      for (const collectionName of Object.keys(this.collections) as CollectionName[]) {
        this.collections[collectionName] = snapshot[collectionName];
      }

      throw error;
    }
  }
}

function createDatabase(initial?: Partial<Record<CollectionName, MemoryDocument[]>>) {
  return new MemoryDatabase({
    storeMembers: [
      {
        _id: "storeMembers-1",
        storeId: "stores-1",
        userId: "users-1",
        openId: "openid-user-a",
        status: "active"
      } satisfies StoreMemberRecord
    ],
    suppliers: [
      {
        _id: "suppliers-1",
        storeId: "stores-1",
        name: "East Market Stall",
        status: "active"
      } satisfies SupplierRecord
    ],
    products: [product()],
    inventoryItems: [
      inventoryItem({
        currentStock: 2,
        totalInboundCount: 4,
        totalSoldCount: 2,
        lastSoldAt: "2026-05-02T10:00:00.000Z",
        stockStatus: "low_stock"
      })
    ],
    stockEntries: [
      stockEntry({
        _id: "stockEntries-old",
        entryDate: "2026-04-01T09:00:00.000Z",
        quantity: 1,
        estimatedRemainingQuantity: 0
      }),
      stockEntry({
        _id: "stockEntries-new",
        entryDate: "2026-04-20T09:00:00.000Z",
        quantity: 3,
        estimatedRemainingQuantity: 2
      })
    ],
    stockMovements: [
      stockMovement({
        _id: "stockMovements-sale",
        operationType: "sell_out",
        quantityChange: -2,
        affectsSales: true,
        operationTime: "2026-05-02T10:00:00.000Z",
        operationGroupId: "sale-group"
      })
    ],
    operationLogs: [],
    ...initial
  });
}

function product(overrides: Partial<ProductRecord> = {}): MemoryDocument {
  return {
    _id: "products-1",
    storeId: "stores-1",
    skuCode: "SKU-001",
    primaryCategory: "womenswear",
    secondaryCategory: "top",
    mainImage: image(),
    extraImages: [],
    supplierId: "suppliers-1",
    purchasePrice: 19.9,
    deletionStatus: "active",
    createdByUserId: "users-1",
    createdAt: "2026-04-01T08:00:00.000Z",
    updatedAt: "2026-04-01T08:00:00.000Z",
    ...overrides
  } satisfies ProductRecord;
}

function inventoryItem(overrides: Partial<InventoryItemRecord> = {}): MemoryDocument {
  return {
    _id: "inventoryItems-1",
    storeId: "stores-1",
    productId: "products-1",
    color: "red",
    size: "M",
    currentStock: 4,
    totalInboundCount: 4,
    totalSoldCount: 0,
    totalOwnerExchangeCount: 0,
    stockStatus: "normal",
    createdAt: "2026-04-01T08:00:00.000Z",
    updatedAt: "2026-04-01T08:00:00.000Z",
    ...overrides
  } satisfies InventoryItemRecord;
}

function stockEntry(overrides: Partial<StockEntryRecord> = {}): MemoryDocument {
  return {
    _id: "stockEntries-1",
    storeId: "stores-1",
    productId: "products-1",
    inventoryItemId: "inventoryItems-1",
    source: "new_product_stock_in",
    entryDate: "2026-04-01T09:00:00.000Z",
    quantity: 4,
    estimatedRemainingQuantity: 4,
    supplierId: "suppliers-1",
    purchasePrice: 19.9,
    operatorUserId: "users-1",
    createdAt: "2026-04-01T09:00:00.000Z",
    ...overrides
  } satisfies StockEntryRecord;
}

function stockMovement(overrides: Partial<StockMovementRecord> = {}): MemoryDocument {
  return {
    _id: "stockMovements-1",
    storeId: "stores-1",
    productId: "products-1",
    inventoryItemId: "inventoryItems-1",
    operationType: "sell_out",
    quantityChange: -1,
    affectsSales: true,
    affectsInventoryAge: true,
    operatorUserId: "users-1",
    operationTime: "2026-05-01T10:00:00.000Z",
    undoStatus: "normal",
    operationGroupId: "operation-group-1",
    ...overrides
  } satisfies StockMovementRecord;
}

function image(): CloudImageRefInput {
  return {
    fileId: "cloud://product-main",
    cloudPath: "stores/stores-1/products/main.jpg",
    usage: "product_main",
    uploadedByUserId: "users-1",
    uploadedAt: "2026-04-01T08:00:00.000Z"
  };
}

function dependencies(database: CloudDatabase) {
  return {
    database,
    getOpenId: () => "openid-user-a",
    now: () => "2026-05-03T10:00:00.000Z",
    randomId: () => "undo-group"
  };
}

function cloneCollections(
  collections: Record<CollectionName, MemoryDocument[]>
): Record<CollectionName, MemoryDocument[]> {
  return {
    storeMembers: collections.storeMembers.map((item) => ({ ...item })),
    suppliers: collections.suppliers.map((item) => ({ ...item })),
    products: collections.products.map((item) => ({ ...item })),
    inventoryItems: collections.inventoryItems.map((item) => ({ ...item })),
    stockEntries: collections.stockEntries.map((item) => ({ ...item })),
    stockMovements: collections.stockMovements.map((item) => ({ ...item })),
    operationLogs: collections.operationLogs.map((item) => ({ ...item }))
  };
}

describe("undoLastInventoryOperation", () => {
  it("undoes the current operator's latest sell out and recalculates FIFO and sales", async () => {
    const database = createDatabase();

    const result = await undoLastInventoryOperation(dependencies(database));

    expect(result.undoneOperationGroupId).toBe("sale-group");
    expect(database.collections.stockMovements).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "stockMovements-sale",
          undoStatus: "undone"
        }),
        expect.objectContaining({
          operationType: "undo",
          quantityChange: 2,
          relatedMovementId: "stockMovements-sale",
          operationGroupId: "undo-group"
        })
      ])
    );
    expect(database.collections.inventoryItems[0]).toMatchObject({
      currentStock: 4,
      totalSoldCount: 0,
      totalOwnerExchangeCount: 0,
      stockStatus: "normal"
    });
    expect(database.collections.stockEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "stockEntries-old",
          estimatedRemainingQuantity: 1
        }),
        expect.objectContaining({
          _id: "stockEntries-new",
          estimatedRemainingQuantity: 3
        })
      ])
    );
    expect(database.collections.operationLogs[0]).toMatchObject({
      action: "undo",
      summary: "undo_last_inventory_operation",
      relatedMovementId: result.reverseMovementIds[0]
    });
  });

  it("undoes a customer return by excluding its returned stock entry", async () => {
    const database = createDatabase({
      inventoryItems: [
        inventoryItem({
          currentStock: 4,
          totalInboundCount: 6,
          totalSoldCount: 2
        })
      ],
      stockEntries: [
        stockEntry({
          _id: "stockEntries-old",
          quantity: 4,
          estimatedRemainingQuantity: 2
        }),
        stockEntry({
          _id: "stockEntries-return",
          source: "customer_return",
          entryDate: "2026-05-02T10:00:00.000Z",
          quantity: 2,
          estimatedRemainingQuantity: 2,
          operationGroupId: "return-group"
        })
      ],
      stockMovements: [
        stockMovement({
          _id: "stockMovements-return",
          operationType: "customer_return",
          quantityChange: 2,
          affectsSales: false,
          operationTime: "2026-05-02T10:00:00.000Z",
          operationGroupId: "return-group"
        })
      ]
    });

    await undoLastInventoryOperation(dependencies(database));

    expect(database.collections.inventoryItems[0]).toMatchObject({
      currentStock: 4,
      totalInboundCount: 4,
      totalSoldCount: 0
    });
    expect(database.collections.stockEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "stockEntries-return",
          estimatedRemainingQuantity: 0
        })
      ])
    );
  });

  it("undoes an owner exchange out and recalculates owner exchange count", async () => {
    const database = createDatabase({
      inventoryItems: [
        inventoryItem({
          currentStock: 2,
          totalInboundCount: 4,
          totalOwnerExchangeCount: 2,
          stockStatus: "low_stock"
        })
      ],
      stockEntries: [
        stockEntry({
          _id: "stockEntries-old",
          entryDate: "2026-04-01T09:00:00.000Z",
          quantity: 1,
          estimatedRemainingQuantity: 0
        }),
        stockEntry({
          _id: "stockEntries-new",
          entryDate: "2026-04-20T09:00:00.000Z",
          quantity: 3,
          estimatedRemainingQuantity: 2
        })
      ],
      stockMovements: [
        stockMovement({
          _id: "stockMovements-owner-exchange",
          operationType: "owner_exchange_out",
          quantityChange: -2,
          affectsSales: false,
          operationTime: "2026-05-02T10:00:00.000Z",
          operationGroupId: "owner-exchange-group"
        })
      ]
    });

    await undoLastInventoryOperation(dependencies(database));

    expect(database.collections.inventoryItems[0]).toMatchObject({
      currentStock: 4,
      totalSoldCount: 0,
      totalOwnerExchangeCount: 0,
      stockStatus: "normal"
    });
    expect(database.collections.stockEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "stockEntries-old",
          estimatedRemainingQuantity: 1
        }),
        expect.objectContaining({
          _id: "stockEntries-new",
          estimatedRemainingQuantity: 3
        })
      ])
    );
  });

  it("undoes a stock adjustment decrease", async () => {
    const database = createDatabase({
      inventoryItems: [
        inventoryItem({
          currentStock: 2,
          totalInboundCount: 4,
          stockStatus: "low_stock"
        })
      ],
      stockEntries: [
        stockEntry({
          _id: "stockEntries-old",
          entryDate: "2026-04-01T09:00:00.000Z",
          quantity: 1,
          estimatedRemainingQuantity: 0
        }),
        stockEntry({
          _id: "stockEntries-new",
          entryDate: "2026-04-20T09:00:00.000Z",
          quantity: 3,
          estimatedRemainingQuantity: 2
        })
      ],
      stockMovements: [
        stockMovement({
          _id: "stockMovements-adjust",
          operationType: "stock_adjustment",
          quantityChange: -2,
          affectsSales: false,
          reason: "盘点少货",
          operationTime: "2026-05-02T10:00:00.000Z",
          operationGroupId: "adjust-group"
        })
      ]
    });

    await undoLastInventoryOperation(dependencies(database));

    expect(database.collections.inventoryItems[0]).toMatchObject({
      currentStock: 4,
      totalInboundCount: 4,
      stockStatus: "normal"
    });
    expect(database.collections.stockEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "stockEntries-old",
          estimatedRemainingQuantity: 1
        }),
        expect.objectContaining({
          _id: "stockEntries-new",
          estimatedRemainingQuantity: 3
        })
      ])
    );
  });

  it("undoes a stock adjustment increase by excluding its adjustment stock entry", async () => {
    const database = createDatabase({
      inventoryItems: [
        inventoryItem({
          currentStock: 6,
          totalInboundCount: 6,
          stockStatus: "normal"
        })
      ],
      stockEntries: [
        stockEntry({
          _id: "stockEntries-old",
          quantity: 4,
          estimatedRemainingQuantity: 4
        }),
        stockEntry({
          _id: "stockEntries-adjust",
          source: "stock_adjustment_increase",
          entryDate: "2026-05-02T10:00:00.000Z",
          quantity: 2,
          estimatedRemainingQuantity: 2,
          operationGroupId: "adjust-increase-group"
        })
      ],
      stockMovements: [
        stockMovement({
          _id: "stockMovements-adjust-increase",
          operationType: "stock_adjustment",
          quantityChange: 2,
          affectsSales: false,
          reason: "盘点多货",
          operationTime: "2026-05-02T10:00:00.000Z",
          operationGroupId: "adjust-increase-group"
        })
      ]
    });

    await undoLastInventoryOperation(dependencies(database));

    expect(database.collections.inventoryItems[0]).toMatchObject({
      currentStock: 4,
      totalInboundCount: 4,
      stockStatus: "normal"
    });
    expect(database.collections.stockEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "stockEntries-adjust",
          estimatedRemainingQuantity: 0
        })
      ])
    );
  });

  it("undoes a customer exchange as one operation group", async () => {
    const database = createDatabase({
      products: [
        product({ _id: "products-return", skuCode: "RETURN-001" }),
        product({ _id: "products-out", skuCode: "OUT-001" })
      ],
      inventoryItems: [
        inventoryItem({
          _id: "inventoryItems-return",
          productId: "products-return",
          currentStock: 2,
          totalInboundCount: 4,
          stockStatus: "low_stock"
        }),
        inventoryItem({
          _id: "inventoryItems-out",
          productId: "products-out",
          currentStock: 2,
          totalInboundCount: 4,
          stockStatus: "low_stock"
        })
      ],
      stockEntries: [
        stockEntry({
          _id: "stockEntries-return-old",
          productId: "products-return",
          inventoryItemId: "inventoryItems-return",
          quantity: 3,
          estimatedRemainingQuantity: 1
        }),
        stockEntry({
          _id: "stockEntries-return-exchange",
          productId: "products-return",
          inventoryItemId: "inventoryItems-return",
          source: "customer_return",
          entryDate: "2026-05-02T10:00:00.000Z",
          quantity: 1,
          estimatedRemainingQuantity: 1,
          operationGroupId: "exchange-group"
        }),
        stockEntry({
          _id: "stockEntries-out-old",
          productId: "products-out",
          inventoryItemId: "inventoryItems-out",
          entryDate: "2026-04-01T09:00:00.000Z",
          quantity: 1,
          estimatedRemainingQuantity: 0
        }),
        stockEntry({
          _id: "stockEntries-out-new",
          productId: "products-out",
          inventoryItemId: "inventoryItems-out",
          entryDate: "2026-04-20T09:00:00.000Z",
          quantity: 3,
          estimatedRemainingQuantity: 2
        })
      ],
      stockMovements: [
        stockMovement({
          _id: "stockMovements-exchange-return",
          productId: "products-return",
          inventoryItemId: "inventoryItems-return",
          operationType: "customer_exchange",
          quantityChange: 1,
          affectsSales: false,
          operationTime: "2026-05-02T10:00:00.000Z",
          operationGroupId: "exchange-group"
        }),
        stockMovement({
          _id: "stockMovements-exchange-out",
          productId: "products-out",
          inventoryItemId: "inventoryItems-out",
          operationType: "customer_exchange",
          quantityChange: -2,
          affectsSales: false,
          operationTime: "2026-05-02T10:00:00.000Z",
          operationGroupId: "exchange-group"
        })
      ]
    });

    const result = await undoLastInventoryOperation(dependencies(database));

    expect(result.undoneMovementIds).toEqual([
      "stockMovements-exchange-out",
      "stockMovements-exchange-return"
    ]);
    expect(database.collections.inventoryItems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "inventoryItems-return",
          currentStock: 3,
          totalInboundCount: 3
        }),
        expect.objectContaining({
          _id: "inventoryItems-out",
          currentStock: 4,
          totalInboundCount: 4
        })
      ])
    );
    expect(database.collections.stockEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "stockEntries-return-exchange",
          estimatedRemainingQuantity: 0
        }),
        expect.objectContaining({
          _id: "stockEntries-out-old",
          estimatedRemainingQuantity: 1
        }),
        expect.objectContaining({
          _id: "stockEntries-out-new",
          estimatedRemainingQuantity: 3
        })
      ])
    );
  });

  it("does not undo an already undone operation again", async () => {
    const database = createDatabase({
      stockMovements: [
        stockMovement({
          _id: "stockMovements-sale",
          operationType: "sell_out",
          quantityChange: -2,
          undoStatus: "undone",
          operationGroupId: "sale-group"
        })
      ]
    });

    await expect(undoLastInventoryOperation(dependencies(database))).rejects.toThrow(
      "No undoable inventory operation for current operator."
    );
  });

  it("does not undo another operator's latest operation", async () => {
    const database = createDatabase({
      stockMovements: [
        stockMovement({
          _id: "stockMovements-other-operator-sale",
          operationType: "sell_out",
          quantityChange: -1,
          operatorUserId: "users-2",
          operationTime: "2026-05-02T10:00:00.000Z",
          operationGroupId: "other-sale"
        })
      ]
    });

    await expect(undoLastInventoryOperation(dependencies(database))).rejects.toThrow(
      "No undoable inventory operation for current operator."
    );

    expect(database.collections.stockMovements[0]).toMatchObject({
      undoStatus: "normal"
    });
  });
});
