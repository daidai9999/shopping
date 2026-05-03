import { describe, expect, it } from "vitest";

import {
  customerExchangeInventoryItem,
  getProductDetail,
  parseCustomerExchangeInventoryItemInput,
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
      products: [
        product({
          _id: "products-return",
          skuCode: "RETURN-001",
          purchasePrice: 18.5
        }),
        product({
          _id: "products-out",
          skuCode: "OUT-001",
          purchasePrice: 29.9
        })
      ],
      inventoryItems: [
        inventoryItem({
          _id: "inventoryItems-return",
          productId: "products-return",
          currentStock: 1,
          totalInboundCount: 3,
          totalSoldCount: 2,
          stockStatus: "low_stock"
        }),
        inventoryItem({
          _id: "inventoryItems-out",
          productId: "products-out",
          currentStock: 4,
          totalInboundCount: 4,
          totalSoldCount: 1,
          totalOwnerExchangeCount: 1,
          stockStatus: "normal"
        })
      ],
      stockEntries: [
        stockEntry({
          _id: "stockEntries-return-old",
          productId: "products-return",
          inventoryItemId: "inventoryItems-return",
          entryDate: "2026-04-01T09:00:00.000Z",
          quantity: 3,
          estimatedRemainingQuantity: 1,
          purchasePrice: 18.5
        }),
        stockEntry({
          _id: "stockEntries-out-old",
          productId: "products-out",
          inventoryItemId: "inventoryItems-out",
          entryDate: "2026-04-02T09:00:00.000Z",
          quantity: 1,
          estimatedRemainingQuantity: 1,
          purchasePrice: 29.9
        }),
        stockEntry({
          _id: "stockEntries-out-new",
          productId: "products-out",
          inventoryItemId: "inventoryItems-out",
          entryDate: "2026-04-20T09:00:00.000Z",
          quantity: 3,
          estimatedRemainingQuantity: 3,
          purchasePrice: 29.9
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
    totalSoldCount: 0,
    totalOwnerExchangeCount: 0,
    lastSoldAt: "2026-04-25T10:00:00.000Z",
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

describe("customerExchangeInventoryItem", () => {
  it("returns one item and exchanges out another item by FIFO as one operation", async () => {
    const database = createDatabase();

    const result = await customerExchangeInventoryItem(
      {
        returnProductId: "products-return",
        returnInventoryItemId: "inventoryItems-return",
        returnQuantity: 1,
        exchangeOutProductId: "products-out",
        exchangeOutInventoryItemId: "inventoryItems-out",
        exchangeOutQuantity: 2
      },
      dependencies(database)
    );

    expect(result.returnedInventoryItem.currentStock).toBe(2);
    expect(result.returnedInventoryItem.totalInboundCount).toBe(4);
    expect(result.exchangedOutInventoryItem.currentStock).toBe(2);
    expect(result.exchangedOutInventoryItem.totalSoldCount).toBe(1);
    expect(result.exchangedOutInventoryItem.totalOwnerExchangeCount).toBe(1);
    expect(result.fifoDeductions).toEqual([
      {
        stockEntryId: "stockEntries-out-old",
        quantityDeducted: 1,
        estimatedRemainingQuantityAfterDeduction: 0
      },
      {
        stockEntryId: "stockEntries-out-new",
        quantityDeducted: 1,
        estimatedRemainingQuantityAfterDeduction: 2
      }
    ]);
    expect(database.collections.inventoryItems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "inventoryItems-return",
          currentStock: 2,
          totalInboundCount: 4,
          stockStatus: "low_stock"
        }),
        expect.objectContaining({
          _id: "inventoryItems-out",
          currentStock: 2,
          totalSoldCount: 1,
          totalOwnerExchangeCount: 1,
          stockStatus: "low_stock"
        })
      ])
    );
    expect(database.collections.stockEntries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "stockEntries-out-old",
          estimatedRemainingQuantity: 0
        }),
        expect.objectContaining({
          _id: "stockEntries-out-new",
          estimatedRemainingQuantity: 2
        }),
        expect.objectContaining({
          source: "customer_return",
          productId: "products-return",
          inventoryItemId: "inventoryItems-return",
          entryDate: "2026-05-03T10:00:00.000Z",
          quantity: 1,
          estimatedRemainingQuantity: 1
        })
      ])
    );
    expect(database.collections.stockMovements).toEqual([
      expect.objectContaining({
        operationType: "customer_exchange",
        productId: "products-return",
        quantityChange: 1,
        affectsSales: false,
        affectsInventoryAge: true,
        operationGroupId: "operation-group-1"
      } satisfies Partial<StockMovementCreateDocument>),
      expect.objectContaining({
        operationType: "customer_exchange",
        productId: "products-out",
        quantityChange: -2,
        affectsSales: false,
        affectsInventoryAge: true,
        operationGroupId: "operation-group-1"
      } satisfies Partial<StockMovementCreateDocument>)
    ]);
    expect(database.collections.operationLogs[0]).toMatchObject({
      action: "stock_out",
      summary: "customer_exchange_inventory_item",
      relatedProductId: "products-out",
      relatedMovementId: result.exchangeOutStockMovementId
    } satisfies Partial<OperationLogCreateDocument>);
  });

  it("does not affect sales or create owner exchange out candidates", async () => {
    const database = createDatabase({
      stockMovements: [
        {
          _id: "stockMovements-old-sale",
          storeId: "stores-1",
          productId: "products-out",
          inventoryItemId: "inventoryItems-out",
          operationType: "sell_out",
          quantityChange: -1,
          affectsSales: true,
          affectsInventoryAge: true,
          operatorUserId: "users-1",
          operationTime: "2026-04-25T10:00:00.000Z",
          undoStatus: "normal",
          operationGroupId: "old-sale"
        }
      ]
    });

    await customerExchangeInventoryItem(
      {
        returnProductId: "products-return",
        returnInventoryItemId: "inventoryItems-return",
        returnQuantity: 1,
        exchangeOutProductId: "products-out",
        exchangeOutInventoryItemId: "inventoryItems-out",
        exchangeOutQuantity: 1
      },
      dependencies(database)
    );

    const detail = await getProductDetail({ productId: "products-out" }, dependencies(database));

    expect(detail.salesSummary).toMatchObject({
      totalSoldCount: 1,
      recent14DaysSoldCount: 1,
      recent30DaysSoldCount: 1,
      lastSoldAt: "2026-04-25T10:00:00.000Z"
    });
    expect(database.collections.stockMovements).toEqual(
      expect.not.arrayContaining([
        expect.objectContaining({
          operationType: "owner_exchange_out"
        })
      ])
    );
  });

  it("rejects exchange out quantity above current stock without return side changes", async () => {
    const database = createDatabase();

    await expect(
      customerExchangeInventoryItem(
        {
          returnProductId: "products-return",
          returnInventoryItemId: "inventoryItems-return",
          returnQuantity: 1,
          exchangeOutProductId: "products-out",
          exchangeOutInventoryItemId: "inventoryItems-out",
          exchangeOutQuantity: 5
        },
        dependencies(database)
      )
    ).rejects.toThrow("Exchange out quantity cannot exceed current stock.");

    expect(database.collections.inventoryItems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "inventoryItems-return",
          currentStock: 1,
          totalInboundCount: 3
        }),
        expect.objectContaining({
          _id: "inventoryItems-out",
          currentStock: 4
        })
      ])
    );
    expect(database.collections.stockEntries).toHaveLength(3);
    expect(database.collections.stockMovements).toHaveLength(0);
  });

  it("rolls back the whole customer exchange when movement write fails", async () => {
    const database = createDatabase(undefined, ["stockMovements"]);

    await expect(
      customerExchangeInventoryItem(
        {
          returnProductId: "products-return",
          returnInventoryItemId: "inventoryItems-return",
          returnQuantity: 1,
          exchangeOutProductId: "products-out",
          exchangeOutInventoryItemId: "inventoryItems-out",
          exchangeOutQuantity: 2
        },
        dependencies(database)
      )
    ).rejects.toThrow("Forced add failure for stockMovements.");

    expect(database.collections.inventoryItems).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: "inventoryItems-return",
          currentStock: 1,
          totalInboundCount: 3
        }),
        expect.objectContaining({
          _id: "inventoryItems-out",
          currentStock: 4
        })
      ])
    );
    expect(database.collections.stockEntries).toEqual(
      expect.arrayContaining([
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
    expect(database.collections.stockEntries).toHaveLength(3);
    expect(database.collections.operationLogs).toHaveLength(0);
  });

  it("parses customer exchange handler input", () => {
    expect(
      parseCustomerExchangeInventoryItemInput({
        returnProductId: " products-return ",
        returnInventoryItemId: " inventoryItems-return ",
        returnQuantity: 1,
        exchangeOutProductId: " products-out ",
        exchangeOutInventoryItemId: " inventoryItems-out ",
        exchangeOutQuantity: 2,
        refundAmount: 99,
        salePrice: 109
      })
    ).toEqual({
      returnProductId: "products-return",
      returnInventoryItemId: "inventoryItems-return",
      returnQuantity: 1,
      exchangeOutProductId: "products-out",
      exchangeOutInventoryItemId: "inventoryItems-out",
      exchangeOutQuantity: 2
    });
    expect(() =>
      parseCustomerExchangeInventoryItemInput({
        returnProductId: "products-return",
        returnInventoryItemId: "inventoryItems-return",
        returnQuantity: 1,
        exchangeOutProductId: "products-out",
        exchangeOutInventoryItemId: "inventoryItems-out",
        exchangeOutQuantity: 0
      })
    ).toThrow("Customer exchange out quantity must be a positive integer.");
  });
});
