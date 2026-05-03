import { describe, expect, it } from "vitest";

import {
  getProductDetail,
  parseSellOutInventoryItemInput,
  sellOutInventoryItem,
  type AddResult,
  type CloudCollection,
  type CloudDatabase,
  type CloudImageRefInput,
  type CloudTransaction,
  type InventoryItemRecord,
  type OperationLogCreateDocument,
  type ProductRecord,
  type StockEntryRecord,
  type StockMovementCreateDocument,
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

    return {
      id
    };
  }

  doc(id: string) {
    return {
      update: async ({ data }: { data: Partial<TDocument> }) => {
        const document = this.collections[this.name].find((item) => item._id === id);

        if (document) {
          Object.assign(document, data);

          return {
            stats: {
              updated: 1
            }
          };
        }

        return {
          stats: {
            updated: 0
          }
        };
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
            return {
              data: matched.slice(0, count) as unknown as TDocument[]
            };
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

function createDatabase(
  initial?: Partial<Record<CollectionName, MemoryDocument[]>>,
  failAddsFor: CollectionName[] = []
) {
  return new MemoryDatabase(
    {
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
      inventoryItems: [inventoryItem()],
      stockEntries: [
        stockEntry({
          _id: "stockEntries-old",
          entryDate: "2026-04-01T09:00:00.000Z",
          quantity: 1,
          estimatedRemainingQuantity: 1
        }),
        stockEntry({
          _id: "stockEntries-new",
          entryDate: "2026-04-20T09:00:00.000Z",
          quantity: 3,
          estimatedRemainingQuantity: 3
        })
      ],
      stockMovements: [],
      operationLogs: [],
      ...initial
    },
    failAddsFor
  );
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
    totalSoldCount: 2,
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
    randomId: () => "operation-group-1"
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

describe("sellOutInventoryItem", () => {
  it("deducts stock by FIFO and records sales movement and operation log", async () => {
    const database = createDatabase();

    const result = await sellOutInventoryItem(
      {
        productId: "products-1",
        inventoryItemId: "inventoryItems-1",
        quantity: 2
      },
      dependencies(database)
    );

    expect(result.inventoryItem.currentStock).toBe(2);
    expect(result.inventoryItem.totalSoldCount).toBe(4);
    expect(result.inventoryItem.lastSoldAt).toBe("2026-05-03T10:00:00.000Z");
    expect(result.fifoDeductions).toEqual([
      {
        stockEntryId: "stockEntries-old",
        quantityDeducted: 1,
        estimatedRemainingQuantityAfterDeduction: 0
      },
      {
        stockEntryId: "stockEntries-new",
        quantityDeducted: 1,
        estimatedRemainingQuantityAfterDeduction: 2
      }
    ]);
    expect(database.collections.inventoryItems[0]).toMatchObject({
      currentStock: 2,
      totalSoldCount: 4,
      stockStatus: "low_stock",
      lastSoldAt: "2026-05-03T10:00:00.000Z"
    });
    expect(database.collections.stockEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "stockEntries-old",
          estimatedRemainingQuantity: 0
        }),
        expect.objectContaining({
          _id: "stockEntries-new",
          estimatedRemainingQuantity: 2
        })
      ])
    );
    expect(database.collections.stockMovements[0]).toMatchObject({
      operationType: "sell_out",
      quantityChange: -2,
      affectsSales: true,
      affectsInventoryAge: true,
      undoStatus: "normal",
      operationGroupId: "operation-group-1"
    } satisfies Partial<StockMovementCreateDocument>);
    expect(database.collections.operationLogs[0]).toMatchObject({
      action: "stock_out",
      summary: "sell_out_inventory_item",
      relatedProductId: "products-1",
      relatedMovementId: result.stockMovementId
    } satisfies Partial<OperationLogCreateDocument>);
  });

  it("updates product detail sales and inventory-age summaries", async () => {
    const database = createDatabase();

    await sellOutInventoryItem(
      {
        productId: "products-1",
        inventoryItemId: "inventoryItems-1",
        quantity: 1
      },
      dependencies(database)
    );

    const detail = await getProductDetail({ productId: "products-1" }, dependencies(database));

    expect(detail.salesSummary).toMatchObject({
      totalSoldCount: 3,
      recent14DaysSoldCount: 1,
      recent30DaysSoldCount: 1,
      lastSoldAt: "2026-05-03T10:00:00.000Z"
    });
    expect(detail.inventoryAgeSummary.stockEntries).toEqual([
      expect.objectContaining({
        id: "stockEntries-new",
        estimatedRemainingQuantity: 3
      })
    ]);
  });

  it("rejects stock out quantity above current stock", async () => {
    const database = createDatabase();

    await expect(
      sellOutInventoryItem(
        {
          productId: "products-1",
          inventoryItemId: "inventoryItems-1",
          quantity: 5
        },
        dependencies(database)
      )
    ).rejects.toThrow("Stock out quantity cannot exceed current stock.");

    expect(database.collections.inventoryItems[0]?.currentStock).toBe(4);
    expect(database.collections.stockMovements).toHaveLength(0);
  });

  it("rolls back inventory and stock entries when movement write fails", async () => {
    const database = createDatabase(undefined, ["stockMovements"]);

    await expect(
      sellOutInventoryItem(
        {
          productId: "products-1",
          inventoryItemId: "inventoryItems-1",
          quantity: 2
        },
        dependencies(database)
      )
    ).rejects.toThrow("Forced add failure for stockMovements.");

    expect(database.collections.inventoryItems[0]).toMatchObject({
      currentStock: 4,
      totalSoldCount: 2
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
    expect(database.collections.operationLogs).toHaveLength(0);
  });

  it("parses sell out handler input", () => {
    expect(
      parseSellOutInventoryItemInput({
        productId: " products-1 ",
        inventoryItemId: " inventoryItems-1 ",
        quantity: 1
      })
    ).toEqual({
      productId: "products-1",
      inventoryItemId: "inventoryItems-1",
      quantity: 1
    });
    expect(() =>
      parseSellOutInventoryItemInput({
        productId: "products-1",
        inventoryItemId: "inventoryItems-1",
        quantity: 0
      })
    ).toThrow("Stock out quantity must be a positive integer.");
  });
});
