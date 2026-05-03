import { describe, expect, it } from "vitest";

import {
  createProductWithStockIn,
  parseCreateProductWithStockInInput,
  parseRestockExistingProductInput,
  restockExistingProduct,
  type AddResult,
  type CloudCollection,
  type CloudDatabase,
  type CloudImageRefInput,
  type CloudTransaction,
  type InventoryItemRecord,
  type ProductRecord,
  type StockEntryCreateDocument,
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
    private readonly collections: Record<CollectionName, MemoryDocument[]>
  ) {}

  async add(document: TDocument): Promise<AddResult> {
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

  constructor(initial?: Partial<Record<CollectionName, MemoryDocument[]>>) {
    this.collections = {
      storeMembers: initial?.storeMembers ?? [],
      suppliers: initial?.suppliers ?? [],
      products: initial?.products ?? [],
      inventoryItems: initial?.inventoryItems ?? [],
      stockEntries: initial?.stockEntries ?? [],
      stockMovements: initial?.stockMovements ?? [],
      operationLogs: initial?.operationLogs ?? []
    };
  }

  collection<TDocument extends object>(name: string): CloudCollection<TDocument> {
    return new MemoryCollection(name as CollectionName, this.collections);
  }

  async runTransaction<TResult>(
    runner: (transaction: CloudTransaction) => Promise<TResult>
  ): Promise<TResult> {
    return runner(this);
  }
}

function createDatabase(initial?: Partial<Record<CollectionName, MemoryDocument[]>>) {
  return new MemoryDatabase({
    storeMembers: [
      {
        _id: "storeMembers-1",
        storeId: "stores-1",
        userId: "openid-user-a",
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
    ...initial
  });
}

function imageRef(
  usage: CloudImageRefInput["usage"],
  fileId = `cloud://${usage}`
): CloudImageRefInput {
  return {
    fileId,
    cloudPath: `stores/stores-1/products/products-1/${usage}.jpg`,
    usage,
    uploadedByUserId: "openid-user-a",
    uploadedAt: "2026-05-02T14:00:00.000Z",
    compressedFileId: `${fileId}-compressed`,
    compressedCloudPath: `stores/stores-1/products/products-1/${usage}-compressed.jpg`
  };
}

function validInput() {
  return {
    skuCode: " A102 ",
    primaryCategory: "womenswear" as const,
    secondaryCategory: "skirt" as const,
    mainImage: imageRef("product_main"),
    supplierId: "suppliers-1",
    purchasePrice: 35.5,
    description: "  summer style  ",
    extraImages: [imageRef("product_extra", "cloud://extra-1")],
    locationText: "  shelf A  ",
    locationImage: imageRef("location", "cloud://location-1"),
    stockItems: [
      {
        color: " black ",
        size: " M ",
        quantity: 3
      },
      {
        color: " black ",
        size: " L ",
        quantity: 1
      }
    ]
  };
}

function existingProduct(): MemoryDocument {
  return {
    _id: "products-1",
    storeId: "stores-1",
    skuCode: "A102",
    primaryCategory: "womenswear",
    secondaryCategory: "skirt",
    mainImage: imageRef("product_main"),
    extraImages: [],
    supplierId: "suppliers-1",
    purchasePrice: 35.5,
    deletionStatus: "active",
    createdByUserId: "openid-user-a",
    createdAt: "2026-05-02T10:00:00.000Z",
    updatedAt: "2026-05-02T10:00:00.000Z"
  } satisfies ProductRecord as unknown as MemoryDocument;
}

function existingInventoryItem(): MemoryDocument {
  return {
    _id: "inventoryItems-1",
    storeId: "stores-1",
    productId: "products-1",
    color: "black",
    size: "M",
    currentStock: 3,
    totalInboundCount: 3,
    totalSoldCount: 2,
    totalOwnerExchangeCount: 1,
    stockStatus: "normal",
    createdAt: "2026-05-02T10:00:00.000Z",
    updatedAt: "2026-05-02T10:00:00.000Z"
  } satisfies InventoryItemRecord as unknown as MemoryDocument;
}

describe("create product with stock in", () => {
  it("creates product, inventory items, stock entries, movements, and operation log", async () => {
    const database = createDatabase();

    const result = await createProductWithStockIn(validInput(), {
      database,
      getOpenId: () => "openid-user-a",
      now: () => "2026-05-02T15:00:00.000Z",
      randomId: () => "operation-group-1"
    });

    expect(result.product).toMatchObject({
      id: "products-1",
      storeId: "stores-1",
      skuCode: "A102",
      primaryCategory: "womenswear",
      secondaryCategory: "skirt",
      description: "summer style",
      supplierId: "suppliers-1",
      purchasePrice: 35.5,
      locationText: "shelf A",
      deletionStatus: "active",
      createdByUserId: "openid-user-a",
      createdAt: "2026-05-02T15:00:00.000Z",
      updatedAt: "2026-05-02T15:00:00.000Z"
    });
    expect(result.inventoryItems).toEqual([
      {
        id: "inventoryItems-1",
        storeId: "stores-1",
        productId: "products-1",
        color: "black",
        size: "M",
        currentStock: 3,
        totalInboundCount: 3,
        totalSoldCount: 0,
        totalOwnerExchangeCount: 0,
        stockStatus: "normal",
        createdAt: "2026-05-02T15:00:00.000Z",
        updatedAt: "2026-05-02T15:00:00.000Z"
      },
      {
        id: "inventoryItems-2",
        storeId: "stores-1",
        productId: "products-1",
        color: "black",
        size: "L",
        currentStock: 1,
        totalInboundCount: 1,
        totalSoldCount: 0,
        totalOwnerExchangeCount: 0,
        stockStatus: "low_stock",
        createdAt: "2026-05-02T15:00:00.000Z",
        updatedAt: "2026-05-02T15:00:00.000Z"
      }
    ]);
    expect(result.stockEntryIds).toEqual(["stockEntries-1", "stockEntries-2"]);
    expect(result.stockMovementIds).toEqual(["stockMovements-1", "stockMovements-2"]);
    expect(result.operationLogId).toBe("operationLogs-1");

    expect(database.collections.products).toHaveLength(1);
    expect(database.collections.inventoryItems).toHaveLength(2);
    expect(database.collections.stockEntries).toEqual([
      {
        _id: "stockEntries-1",
        storeId: "stores-1",
        productId: "products-1",
        inventoryItemId: "inventoryItems-1",
        source: "new_product_stock_in",
        entryDate: "2026-05-02T15:00:00.000Z",
        quantity: 3,
        estimatedRemainingQuantity: 3,
        supplierId: "suppliers-1",
        purchasePrice: 35.5,
        operatorUserId: "openid-user-a",
        createdAt: "2026-05-02T15:00:00.000Z"
      } satisfies StockEntryCreateDocument & { _id: string },
      {
        _id: "stockEntries-2",
        storeId: "stores-1",
        productId: "products-1",
        inventoryItemId: "inventoryItems-2",
        source: "new_product_stock_in",
        entryDate: "2026-05-02T15:00:00.000Z",
        quantity: 1,
        estimatedRemainingQuantity: 1,
        supplierId: "suppliers-1",
        purchasePrice: 35.5,
        operatorUserId: "openid-user-a",
        createdAt: "2026-05-02T15:00:00.000Z"
      } satisfies StockEntryCreateDocument & { _id: string }
    ]);
    expect(database.collections.stockMovements).toEqual([
      {
        _id: "stockMovements-1",
        storeId: "stores-1",
        productId: "products-1",
        inventoryItemId: "inventoryItems-1",
        operationType: "stock_in",
        quantityChange: 3,
        affectsSales: false,
        affectsInventoryAge: true,
        operatorUserId: "openid-user-a",
        operationTime: "2026-05-02T15:00:00.000Z",
        undoStatus: "normal",
        operationGroupId: "operation-group-1"
      } satisfies StockMovementCreateDocument & { _id: string },
      {
        _id: "stockMovements-2",
        storeId: "stores-1",
        productId: "products-1",
        inventoryItemId: "inventoryItems-2",
        operationType: "stock_in",
        quantityChange: 1,
        affectsSales: false,
        affectsInventoryAge: true,
        operatorUserId: "openid-user-a",
        operationTime: "2026-05-02T15:00:00.000Z",
        undoStatus: "normal",
        operationGroupId: "operation-group-1"
      } satisfies StockMovementCreateDocument & { _id: string }
    ]);
    expect(database.collections.operationLogs).toEqual([
      {
        _id: "operationLogs-1",
        storeId: "stores-1",
        targetType: "product",
        targetId: "products-1",
        action: "create",
        summary: "create_product_with_stock_in",
        operatorUserId: "openid-user-a",
        operationTime: "2026-05-02T15:00:00.000Z",
        relatedProductId: "products-1"
      }
    ]);
  });

  it("rejects missing required fields", async () => {
    const database = createDatabase();

    await expect(
      createProductWithStockIn(
        {
          ...validInput(),
          mainImage: undefined as unknown as CloudImageRefInput
        },
        {
          database,
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Main image is required.");

    expect(() =>
      parseCreateProductWithStockInInput({
        ...validInput(),
        skuCode: " "
      })
    ).toThrow("Sku code is required.");

    expect(() =>
      parseCreateProductWithStockInInput({
        ...validInput(),
        primaryCategory: "menswear",
        secondaryCategory: "skirt"
      })
    ).toThrow("Product secondary category does not match primary category.");

    expect(() =>
      parseCreateProductWithStockInInput({
        ...validInput(),
        purchasePrice: 0
      })
    ).toThrow("Purchase price is required.");

    expect(() =>
      parseCreateProductWithStockInInput({
        ...validInput(),
        supplierId: " "
      })
    ).toThrow("Supplier id is required.");
  });

  it("rejects duplicate sku code in the same store", async () => {
    const database = createDatabase({
      products: [
        {
          _id: "products-1",
          storeId: "stores-1",
          skuCode: "A102",
          primaryCategory: "womenswear",
          secondaryCategory: "skirt",
          mainImage: imageRef("product_main"),
          extraImages: [],
          supplierId: "suppliers-1",
          purchasePrice: 35.5,
          deletionStatus: "active",
          createdByUserId: "openid-user-a",
          createdAt: "2026-05-02T10:00:00.000Z",
          updatedAt: "2026-05-02T10:00:00.000Z"
        } satisfies ProductRecord
      ]
    });

    await expect(
      createProductWithStockIn(validInput(), {
        database,
        getOpenId: () => "openid-user-a"
      })
    ).rejects.toThrow("Product sku code already exists in current store. Use restock instead.");

    expect(database.collections.products).toHaveLength(1);
    expect(database.collections.inventoryItems).toHaveLength(0);
  });

  it("allows the same sku code in a different store", async () => {
    const database = createDatabase({
      products: [
        {
          _id: "products-1",
          storeId: "stores-2",
          skuCode: "A102",
          primaryCategory: "womenswear",
          secondaryCategory: "skirt",
          mainImage: imageRef("product_main"),
          extraImages: [],
          supplierId: "suppliers-other",
          purchasePrice: 35.5,
          deletionStatus: "active",
          createdByUserId: "openid-user-b",
          createdAt: "2026-05-02T10:00:00.000Z",
          updatedAt: "2026-05-02T10:00:00.000Z"
        } satisfies ProductRecord
      ]
    });

    const result = await createProductWithStockIn(validInput(), {
      database,
      getOpenId: () => "openid-user-a",
      now: () => "2026-05-02T15:00:00.000Z",
      randomId: () => "operation-group-1"
    });

    expect(result.product.storeId).toBe("stores-1");
    expect(database.collections.products).toHaveLength(2);
  });

  it("rejects supplier outside current store or disabled supplier", async () => {
    await expect(
      createProductWithStockIn(validInput(), {
        database: createDatabase({
          suppliers: [
            {
              _id: "suppliers-1",
              storeId: "stores-2",
              name: "Other Store Supplier",
              status: "active"
            } satisfies SupplierRecord
          ]
        }),
        getOpenId: () => "openid-user-a"
      })
    ).rejects.toThrow("Supplier does not exist in current store.");

    await expect(
      createProductWithStockIn(validInput(), {
        database: createDatabase({
          suppliers: [
            {
              _id: "suppliers-1",
              storeId: "stores-1",
              name: "Disabled Supplier",
              status: "disabled"
            } satisfies SupplierRecord
          ]
        }),
        getOpenId: () => "openid-user-a"
      })
    ).rejects.toThrow("Supplier does not exist in current store.");
  });

  it("requires a current store member", async () => {
    await expect(
      createProductWithStockIn(validInput(), {
        database: new MemoryDatabase(),
        getOpenId: () => "openid-unbound"
      })
    ).rejects.toThrow("Current user is not bound to a store.");
  });

  it("validates stock items and image usages", () => {
    expect(() =>
      parseCreateProductWithStockInInput({
        ...validInput(),
        stockItems: []
      })
    ).toThrow("At least one stock item is required.");

    expect(() =>
      parseCreateProductWithStockInInput({
        ...validInput(),
        stockItems: [{ size: "M", quantity: 0 }]
      })
    ).toThrow("Stock quantity must be a positive integer.");

    expect(() =>
      parseCreateProductWithStockInInput({
        ...validInput(),
        stockItems: [
          { color: "black", size: "M", quantity: 1 },
          { color: " black ", size: " M ", quantity: 2 }
        ]
      })
    ).toThrow("Duplicate color and size stock item.");

    expect(() =>
      parseCreateProductWithStockInInput({
        ...validInput(),
        mainImage: imageRef("product_extra")
      })
    ).toThrow("Main image usage must be product_main.");

    expect(() =>
      parseCreateProductWithStockInInput({
        ...validInput(),
        extraImages: [imageRef("location")]
      })
    ).toThrow("Extra image usage must be product_extra.");
  });

  it("supports stock item without color", async () => {
    const database = createDatabase();

    const result = await createProductWithStockIn(
      {
        ...validInput(),
        stockItems: [{ size: "one_size", quantity: 5 }]
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T15:00:00.000Z",
        randomId: () => "operation-group-1"
      }
    );

    expect(result.inventoryItems).toEqual([
      {
        id: "inventoryItems-1",
        storeId: "stores-1",
        productId: "products-1",
        size: "one_size",
        currentStock: 5,
        totalInboundCount: 5,
        totalSoldCount: 0,
        totalOwnerExchangeCount: 0,
        stockStatus: "normal",
        createdAt: "2026-05-02T15:00:00.000Z",
        updatedAt: "2026-05-02T15:00:00.000Z"
      }
    ]);
  });
});

describe("restock existing product", () => {
  it("increases existing color and size inventory and writes stock records", async () => {
    const database = createDatabase({
      products: [existingProduct()],
      inventoryItems: [existingInventoryItem()]
    });

    const result = await restockExistingProduct(
      {
        productId: "products-1",
        stockItems: [{ color: " black ", size: " M ", quantity: 4 }]
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T16:00:00.000Z",
        randomId: () => "restock-operation-1"
      }
    );

    expect(result).toEqual({
      productId: "products-1",
      inventoryItems: [
        {
          id: "inventoryItems-1",
          storeId: "stores-1",
          productId: "products-1",
          color: "black",
          size: "M",
          currentStock: 7,
          totalInboundCount: 7,
          totalSoldCount: 2,
          totalOwnerExchangeCount: 1,
          stockStatus: "normal",
          createdAt: "2026-05-02T10:00:00.000Z",
          updatedAt: "2026-05-02T16:00:00.000Z"
        }
      ],
      stockEntryIds: ["stockEntries-1"],
      stockMovementIds: ["stockMovements-1"],
      operationLogId: "operationLogs-1"
    });
    expect(database.collections.inventoryItems[0]).toMatchObject({
      currentStock: 7,
      totalInboundCount: 7,
      totalSoldCount: 2,
      totalOwnerExchangeCount: 1,
      updatedAt: "2026-05-02T16:00:00.000Z"
    });
    expect(database.collections.stockEntries).toEqual([
      {
        _id: "stockEntries-1",
        storeId: "stores-1",
        productId: "products-1",
        inventoryItemId: "inventoryItems-1",
        source: "restock",
        entryDate: "2026-05-02T16:00:00.000Z",
        quantity: 4,
        estimatedRemainingQuantity: 4,
        supplierId: "suppliers-1",
        purchasePrice: 35.5,
        operatorUserId: "openid-user-a",
        createdAt: "2026-05-02T16:00:00.000Z"
      }
    ]);
    expect(database.collections.stockMovements).toEqual([
      {
        _id: "stockMovements-1",
        storeId: "stores-1",
        productId: "products-1",
        inventoryItemId: "inventoryItems-1",
        operationType: "stock_in",
        quantityChange: 4,
        affectsSales: false,
        affectsInventoryAge: true,
        operatorUserId: "openid-user-a",
        operationTime: "2026-05-02T16:00:00.000Z",
        undoStatus: "normal",
        operationGroupId: "restock-operation-1"
      }
    ]);
    expect(database.collections.operationLogs).toEqual([
      {
        _id: "operationLogs-1",
        storeId: "stores-1",
        targetType: "product",
        targetId: "products-1",
        action: "create",
        summary: "restock_existing_product",
        operatorUserId: "openid-user-a",
        operationTime: "2026-05-02T16:00:00.000Z",
        relatedProductId: "products-1"
      }
    ]);
  });

  it("creates a new inventory item when restocking a new color and size", async () => {
    const database = createDatabase({
      products: [existingProduct()],
      inventoryItems: [existingInventoryItem()]
    });

    const result = await restockExistingProduct(
      {
        productId: "products-1",
        supplierId: "suppliers-1",
        purchasePrice: 36,
        stockItems: [{ color: "white", size: "L", quantity: 2 }]
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T16:00:00.000Z",
        randomId: () => "restock-operation-1"
      }
    );

    expect(result.inventoryItems).toEqual([
      {
        id: "inventoryItems-2",
        storeId: "stores-1",
        productId: "products-1",
        color: "white",
        size: "L",
        currentStock: 2,
        totalInboundCount: 2,
        totalSoldCount: 0,
        totalOwnerExchangeCount: 0,
        stockStatus: "low_stock",
        createdAt: "2026-05-02T16:00:00.000Z",
        updatedAt: "2026-05-02T16:00:00.000Z"
      }
    ]);
    expect(database.collections.inventoryItems).toHaveLength(2);
    expect(database.collections.stockEntries[0]).toMatchObject({
      source: "restock",
      inventoryItemId: "inventoryItems-2",
      supplierId: "suppliers-1",
      purchasePrice: 36,
      quantity: 2,
      estimatedRemainingQuantity: 2
    });
  });

  it("can restock an item without color separately from a colored item", async () => {
    const database = createDatabase({
      products: [existingProduct()],
      inventoryItems: [existingInventoryItem()]
    });

    const result = await restockExistingProduct(
      {
        productId: "products-1",
        stockItems: [{ size: "M", quantity: 5 }]
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T16:00:00.000Z",
        randomId: () => "restock-operation-1"
      }
    );

    expect(result.inventoryItems[0]).toMatchObject({
      id: "inventoryItems-2",
      size: "M",
      currentStock: 5,
      totalInboundCount: 5
    });
    expect(result.inventoryItems[0]).not.toHaveProperty("color");
  });

  it("rejects missing product, deleted product, and product from another store", async () => {
    await expect(
      restockExistingProduct(
        {
          productId: "products-missing",
          stockItems: [{ size: "M", quantity: 1 }]
        },
        {
          database: createDatabase(),
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Product does not exist in current store.");

    await expect(
      restockExistingProduct(
        {
          productId: "products-1",
          stockItems: [{ size: "M", quantity: 1 }]
        },
        {
          database: createDatabase({
            products: [{ ...existingProduct(), deletionStatus: "deleted" }]
          }),
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Product does not exist in current store.");

    await expect(
      restockExistingProduct(
        {
          productId: "products-1",
          stockItems: [{ size: "M", quantity: 1 }]
        },
        {
          database: createDatabase({
            products: [{ ...existingProduct(), storeId: "stores-2" }]
          }),
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Product does not exist in current store.");
  });

  it("rejects supplier outside current store or disabled supplier during restock", async () => {
    await expect(
      restockExistingProduct(
        {
          productId: "products-1",
          supplierId: "suppliers-2",
          stockItems: [{ size: "M", quantity: 1 }]
        },
        {
          database: createDatabase({
            products: [existingProduct()],
            suppliers: [
              {
                _id: "suppliers-2",
                storeId: "stores-2",
                name: "Other Store Supplier",
                status: "active"
              } satisfies SupplierRecord
            ]
          }),
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Supplier does not exist in current store.");

    await expect(
      restockExistingProduct(
        {
          productId: "products-1",
          supplierId: "suppliers-1",
          stockItems: [{ size: "M", quantity: 1 }]
        },
        {
          database: createDatabase({
            products: [existingProduct()],
            suppliers: [
              {
                _id: "suppliers-1",
                storeId: "stores-1",
                name: "Disabled Supplier",
                status: "disabled"
              } satisfies SupplierRecord
            ]
          }),
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Supplier does not exist in current store.");
  });

  it("requires a current store member for restock", async () => {
    await expect(
      restockExistingProduct(
        {
          productId: "products-1",
          stockItems: [{ size: "M", quantity: 1 }]
        },
        {
          database: new MemoryDatabase(),
          getOpenId: () => "openid-unbound"
        }
      )
    ).rejects.toThrow("Current user is not bound to a store.");
  });

  it("normalizes and validates restock input", () => {
    expect(
      parseRestockExistingProductInput({
        productId: " products-1 ",
        supplierId: " suppliers-1 ",
        purchasePrice: 36.126,
        stockItems: [{ color: " black ", size: " M ", quantity: 1 }]
      })
    ).toEqual({
      productId: "products-1",
      supplierId: "suppliers-1",
      purchasePrice: 36.13,
      stockItems: [{ color: "black", size: "M", quantity: 1 }]
    });

    expect(() =>
      parseRestockExistingProductInput({
        productId: "products-1",
        stockItems: []
      })
    ).toThrow("At least one stock item is required.");

    expect(() =>
      parseRestockExistingProductInput({
        productId: "products-1",
        stockItems: [{ size: "M", quantity: 0 }]
      })
    ).toThrow("Stock quantity must be a positive integer.");
  });
});
