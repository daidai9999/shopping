import { describe, expect, it } from "vitest";

import {
  getProductDetail,
  listProducts,
  parseGetProductDetailInput,
  parseListProductsInput,
  parseUpdateProductInfoAndLocationInput,
  updateProductInfoAndLocation,
  type AddResult,
  type CloudCollection,
  type CloudDatabase,
  type CloudImageRefInput,
  type CloudTransaction,
  type InventoryItemRecord,
  type ProductRecord,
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
        }

        return {
          stats: {
            updated: document ? 1 : 0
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

function imageRef(
  usage: CloudImageRefInput["usage"],
  fileId = `cloud://${usage}`
): CloudImageRefInput {
  return {
    fileId,
    cloudPath: `stores/stores-1/products/products-1/${usage}.jpg`,
    usage,
    uploadedByUserId: "openid-user-a",
    uploadedAt: "2026-05-02T10:00:00.000Z"
  };
}

function product(overrides?: Partial<ProductRecord>): MemoryDocument {
  return {
    _id: "products-1",
    storeId: "stores-1",
    skuCode: "A102",
    primaryCategory: "womenswear",
    secondaryCategory: "skirt",
    description: "summer floral dress",
    mainImage: imageRef("product_main"),
    extraImages: [imageRef("product_extra", "cloud://extra-1")],
    supplierId: "suppliers-1",
    purchasePrice: 35.5,
    locationText: "shelf A",
    deletionStatus: "active",
    createdByUserId: "openid-user-a",
    createdAt: "2026-05-02T10:00:00.000Z",
    updatedAt: "2026-05-02T10:00:00.000Z",
    ...overrides
  } satisfies ProductRecord as unknown as MemoryDocument;
}

function inventory(overrides?: Partial<InventoryItemRecord>): MemoryDocument {
  return {
    _id: "inventoryItems-1",
    storeId: "stores-1",
    productId: "products-1",
    color: "black",
    size: "M",
    currentStock: 3,
    totalInboundCount: 5,
    totalSoldCount: 2,
    totalOwnerExchangeCount: 0,
    stockStatus: "normal",
    createdAt: "2026-05-02T10:00:00.000Z",
    updatedAt: "2026-05-02T10:00:00.000Z",
    ...overrides
  } satisfies InventoryItemRecord as unknown as MemoryDocument;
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
      } satisfies SupplierRecord,
      {
        _id: "suppliers-2",
        storeId: "stores-1",
        name: "North Market Stall",
        status: "active"
      } satisfies SupplierRecord
    ],
    ...initial
  });
}

describe("product queries", () => {
  it("lists active products with image, sku, type, stock, price, supplier, and location status", async () => {
    const database = createDatabase({
      products: [
        product(),
        product({
          _id: "products-2",
          skuCode: "B205",
          supplierId: "suppliers-2",
          deletionStatus: "deleted"
        })
      ],
      inventoryItems: [
        inventory(),
        inventory({
          _id: "inventoryItems-2",
          size: "L",
          currentStock: 1,
          totalInboundCount: 1,
          totalSoldCount: 0,
          stockStatus: "low_stock"
        }),
        inventory({
          _id: "inventoryItems-3",
          productId: "products-2",
          currentStock: 9
        })
      ]
    });

    const result = await listProducts(
      {},
      {
        database,
        getOpenId: () => "openid-user-a"
      }
    );

    expect(result.products).toEqual([
      {
        id: "products-1",
        storeId: "stores-1",
        skuCode: "A102",
        primaryCategory: "womenswear",
        secondaryCategory: "skirt",
        description: "summer floral dress",
        mainImage: imageRef("product_main"),
        supplierId: "suppliers-1",
        supplierName: "East Market Stall",
        purchasePrice: 35.5,
        totalStock: 4,
        locationStatus: "set",
        locationText: "shelf A",
        stockStatuses: ["normal", "low_stock"],
        deletionStatus: "active"
      }
    ]);
  });

  it("filters by sku, category, supplier, color, size, and stock status", async () => {
    const database = createDatabase({
      products: [
        product(),
        product({
          _id: "products-2",
          skuCode: "B205",
          primaryCategory: "menswear",
          secondaryCategory: "pants",
          supplierId: "suppliers-2"
        })
      ],
      inventoryItems: [
        inventory(),
        inventory({
          _id: "inventoryItems-2",
          productId: "products-2",
          color: "white",
          size: "L",
          currentStock: 0,
          stockStatus: "out_of_stock"
        })
      ]
    });
    const dependencies = {
      database,
      getOpenId: () => "openid-user-a"
    };

    await expect(listProducts({ skuCode: "a10" }, dependencies)).resolves.toHaveProperty(
      "products.0.skuCode",
      "A102"
    );
    await expect(
      listProducts({ primaryCategory: "menswear", secondaryCategory: "pants" }, dependencies)
    ).resolves.toHaveProperty("products.0.skuCode", "B205");
    await expect(listProducts({ supplierId: "suppliers-2" }, dependencies)).resolves.toHaveProperty(
      "products.0.skuCode",
      "B205"
    );
    await expect(
      listProducts({ color: "white", size: "L", stockStatus: "out_of_stock" }, dependencies)
    ).resolves.toHaveProperty("products.0.skuCode", "B205");
  });

  it("returns product detail with all color and size inventory, sales, age, and logs", async () => {
    const database = createDatabase({
      products: [product({ locationImage: imageRef("location", "cloud://location-1") })],
      inventoryItems: [
        inventory(),
        inventory({
          _id: "inventoryItems-2",
          color: "black",
          size: "L",
          currentStock: 1,
          totalInboundCount: 1,
          totalSoldCount: 0,
          stockStatus: "low_stock"
        })
      ],
      stockEntries: [
        {
          _id: "stockEntries-1",
          storeId: "stores-1",
          productId: "products-1",
          inventoryItemId: "inventoryItems-1",
          source: "new_product_stock_in",
          entryDate: "2026-04-02T10:00:00.000Z",
          quantity: 5,
          estimatedRemainingQuantity: 3,
          supplierId: "suppliers-1",
          purchasePrice: 35.5,
          operatorUserId: "openid-user-a",
          createdAt: "2026-04-02T10:00:00.000Z"
        },
        {
          _id: "stockEntries-2",
          storeId: "stores-1",
          productId: "products-1",
          inventoryItemId: "inventoryItems-2",
          source: "restock",
          entryDate: "2026-05-01T10:00:00.000Z",
          quantity: 1,
          estimatedRemainingQuantity: 1,
          supplierId: "suppliers-1",
          purchasePrice: 35.5,
          operatorUserId: "openid-user-a",
          createdAt: "2026-05-01T10:00:00.000Z"
        }
      ],
      stockMovements: [
        {
          _id: "stockMovements-1",
          storeId: "stores-1",
          productId: "products-1",
          inventoryItemId: "inventoryItems-1",
          operationType: "sell_out",
          quantityChange: -2,
          affectsSales: true,
          affectsInventoryAge: true,
          operatorUserId: "openid-user-a",
          operationTime: "2026-04-28T10:00:00.000Z",
          undoStatus: "normal",
          operationGroupId: "sell-1"
        }
      ],
      operationLogs: [
        {
          _id: "operationLogs-1",
          storeId: "stores-1",
          targetType: "product",
          targetId: "products-1",
          action: "create",
          summary: "create_product_with_stock_in",
          operatorUserId: "openid-user-a",
          operationTime: "2026-05-02T10:00:00.000Z",
          relatedProductId: "products-1"
        }
      ]
    });

    const result = await getProductDetail(
      {
        productId: "products-1"
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T10:00:00.000Z"
      }
    );

    expect(result.product).toMatchObject({
      id: "products-1",
      skuCode: "A102",
      purchasePrice: 35.5,
      locationText: "shelf A"
    });
    expect(result.inventoryItems).toHaveLength(2);
    expect(
      result.inventoryItems.map((item) => `${item.color}-${item.size}-${item.currentStock}`)
    ).toEqual(["black-M-3", "black-L-1"]);
    expect(result.salesSummary).toMatchObject({
      totalSoldCount: 2,
      recent14DaysSoldCount: 2,
      recent30DaysSoldCount: 2
    });
    expect(result.inventoryAgeSummary).toMatchObject({
      earliestEntryDate: "2026-04-02T10:00:00.000Z",
      oldestInventoryAgeDays: 30,
      estimatedRemainingQuantity: 4
    });
    expect(result.operationLogs).toEqual([
      {
        id: "operationLogs-1",
        action: "create",
        summary: "create_product_with_stock_in",
        operatorUserId: "openid-user-a",
        operationTime: "2026-05-02T10:00:00.000Z"
      }
    ]);
  });

  it("validates query input and rejects missing detail product", async () => {
    expect(parseListProductsInput({ action: "listProducts", limit: 20 })).toEqual({
      limit: 20
    });
    expect(parseGetProductDetailInput({ productId: " products-1 " })).toEqual({
      productId: "products-1"
    });
    expect(() => parseListProductsInput({ stockStatus: "invalid" })).toThrow(
      "Stock status is invalid."
    );

    await expect(
      getProductDetail(
        {
          productId: "products-missing"
        },
        {
          database: createDatabase(),
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Product does not exist in current store.");
  });

  it("updates product basic info and location while writing an operation log", async () => {
    const database = createDatabase({
      products: [product()],
      inventoryItems: [inventory()]
    });

    const result = await updateProductInfoAndLocation(
      {
        productId: "products-1",
        primaryCategory: "menswear",
        secondaryCategory: "pants",
        description: "updated cotton pants",
        locationText: "rack B-2",
        locationImage: imageRef("location", "cloud://location-updated")
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T12:00:00.000Z"
      }
    );

    expect(result.product).toMatchObject({
      id: "products-1",
      primaryCategory: "menswear",
      secondaryCategory: "pants",
      description: "updated cotton pants",
      locationText: "rack B-2",
      locationImage: imageRef("location", "cloud://location-updated"),
      updatedAt: "2026-05-02T12:00:00.000Z"
    });
    expect(database.collections.products[0]).toMatchObject({
      primaryCategory: "menswear",
      secondaryCategory: "pants",
      description: "updated cotton pants",
      locationText: "rack B-2"
    });
    expect(database.collections.operationLogs).toEqual([
      {
        _id: "operationLogs-1",
        storeId: "stores-1",
        targetType: "product",
        targetId: "products-1",
        action: "update",
        summary: "update_product_info_and_location",
        operatorUserId: "openid-user-a",
        operationTime: "2026-05-02T12:00:00.000Z",
        relatedProductId: "products-1"
      }
    ]);

    await expect(
      getProductDetail(
        {
          productId: "products-1"
        },
        {
          database,
          getOpenId: () => "openid-user-a",
          now: () => "2026-05-02T12:00:00.000Z"
        }
      )
    ).resolves.toHaveProperty("operationLogs.0.summary", "update_product_info_and_location");
  });

  it("rejects inventory fields in product update input without changing inventory", async () => {
    const database = createDatabase({
      products: [product()],
      inventoryItems: [inventory()]
    });
    const beforeInventory = { ...database.collections.inventoryItems[0] };

    expect(() =>
      parseUpdateProductInfoAndLocationInput({
        productId: "products-1",
        currentStock: 99,
        description: "bad direct stock write"
      })
    ).toThrow("Product update cannot change inventory fields.");
    await expect(
      updateProductInfoAndLocation(
        {
          productId: "products-1",
          description: "bad direct stock write",
          stockItems: [{ size: "M", quantity: 99 }]
        } as never,
        {
          database,
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Product update cannot change inventory fields.");
    expect(database.collections.inventoryItems[0]).toEqual(beforeInventory);
  });
});
