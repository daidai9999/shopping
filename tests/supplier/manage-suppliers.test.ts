import { describe, expect, it } from "vitest";

import {
  createSupplier,
  disableSupplier,
  listSuppliers,
  parseCreateSupplierInput,
  updateSupplier,
  type AddResult,
  type CloudCollection,
  type CloudDatabase,
  type CloudTransaction,
  type StoreMemberRecord,
  type SupplierRecord
} from "../../cloudfunctions/supplier/manage-suppliers";

type CollectionName = "storeMembers" | "suppliers" | "operationLogs" | "products";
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
      operationLogs: initial?.operationLogs ?? [],
      products: initial?.products ?? []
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
    ...initial
  });
}

describe("manage suppliers", () => {
  it("creates a supplier in the current member store and writes an operation log", async () => {
    const database = createDatabase();

    const result = await createSupplier(
      {
        name: "  East Market Stall  ",
        note: "  gate 2  "
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T11:00:00.000Z"
      }
    );

    expect(result).toEqual({
      supplier: {
        id: "suppliers-1",
        storeId: "stores-1",
        name: "East Market Stall",
        note: "gate 2",
        status: "active",
        createdByUserId: "openid-user-a",
        createdAt: "2026-05-02T11:00:00.000Z",
        updatedAt: "2026-05-02T11:00:00.000Z"
      },
      operationLogId: "operationLogs-1"
    });
    expect(database.collections.suppliers).toEqual([
      {
        _id: "suppliers-1",
        storeId: "stores-1",
        name: "East Market Stall",
        note: "gate 2",
        status: "active",
        createdByUserId: "openid-user-a",
        createdAt: "2026-05-02T11:00:00.000Z",
        updatedAt: "2026-05-02T11:00:00.000Z"
      } satisfies SupplierRecord
    ]);
    expect(database.collections.operationLogs).toEqual([
      {
        _id: "operationLogs-1",
        storeId: "stores-1",
        targetType: "supplier",
        targetId: "suppliers-1",
        action: "create",
        summary: "create_supplier",
        operatorUserId: "openid-user-a",
        operationTime: "2026-05-02T11:00:00.000Z"
      }
    ]);
  });

  it("rejects duplicate supplier names in the same store", async () => {
    const database = createDatabase({
      suppliers: [
        {
          _id: "suppliers-1",
          storeId: "stores-1",
          name: "East Market Stall",
          status: "active",
          createdByUserId: "openid-user-a",
          createdAt: "2026-05-02T10:00:00.000Z",
          updatedAt: "2026-05-02T10:00:00.000Z"
        } satisfies SupplierRecord
      ]
    });

    await expect(
      createSupplier(
        {
          name: "East Market Stall"
        },
        {
          database,
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Supplier name already exists in current store.");

    expect(database.collections.suppliers).toHaveLength(1);
  });

  it("allows different stores to use the same supplier name", async () => {
    const database = createDatabase({
      suppliers: [
        {
          _id: "suppliers-1",
          storeId: "stores-2",
          name: "East Market Stall",
          status: "active",
          createdByUserId: "openid-user-b",
          createdAt: "2026-05-02T10:00:00.000Z",
          updatedAt: "2026-05-02T10:00:00.000Z"
        } satisfies SupplierRecord
      ]
    });

    const result = await createSupplier(
      {
        name: "East Market Stall"
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T11:00:00.000Z"
      }
    );

    expect(result.supplier.storeId).toBe("stores-1");
    expect(database.collections.suppliers).toHaveLength(2);
  });

  it("lists only active suppliers for the current store by default", async () => {
    const database = createDatabase({
      suppliers: [
        {
          _id: "suppliers-1",
          storeId: "stores-1",
          name: "Active Supplier",
          status: "active",
          createdByUserId: "openid-user-a",
          createdAt: "2026-05-02T10:00:00.000Z",
          updatedAt: "2026-05-02T10:00:00.000Z"
        } satisfies SupplierRecord,
        {
          _id: "suppliers-2",
          storeId: "stores-1",
          name: "Disabled Supplier",
          status: "disabled",
          createdByUserId: "openid-user-a",
          createdAt: "2026-05-02T10:00:00.000Z",
          updatedAt: "2026-05-02T10:00:00.000Z"
        } satisfies SupplierRecord,
        {
          _id: "suppliers-3",
          storeId: "stores-2",
          name: "Other Store Supplier",
          status: "active",
          createdByUserId: "openid-user-b",
          createdAt: "2026-05-02T10:00:00.000Z",
          updatedAt: "2026-05-02T10:00:00.000Z"
        } satisfies SupplierRecord
      ]
    });

    await expect(
      listSuppliers({}, { database, getOpenId: () => "openid-user-a" })
    ).resolves.toEqual([
      {
        id: "suppliers-1",
        storeId: "stores-1",
        name: "Active Supplier",
        status: "active",
        createdByUserId: "openid-user-a",
        createdAt: "2026-05-02T10:00:00.000Z",
        updatedAt: "2026-05-02T10:00:00.000Z"
      }
    ]);
  });

  it("updates supplier name and note while keeping the store boundary", async () => {
    const database = createDatabase({
      suppliers: [
        {
          _id: "suppliers-1",
          storeId: "stores-1",
          name: "Old Supplier",
          status: "active",
          createdByUserId: "openid-user-a",
          createdAt: "2026-05-02T10:00:00.000Z",
          updatedAt: "2026-05-02T10:00:00.000Z"
        } satisfies SupplierRecord
      ]
    });

    const result = await updateSupplier(
      {
        supplierId: "suppliers-1",
        name: "New Supplier",
        note: "updated location"
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T12:00:00.000Z"
      }
    );

    expect(result.supplier).toMatchObject({
      id: "suppliers-1",
      storeId: "stores-1",
      name: "New Supplier",
      note: "updated location",
      status: "active",
      updatedAt: "2026-05-02T12:00:00.000Z"
    });
    expect(database.collections.operationLogs[0]).toMatchObject({
      targetType: "supplier",
      targetId: "suppliers-1",
      action: "update",
      summary: "update_supplier"
    });
  });

  it("disables a supplier without changing historical product records", async () => {
    const database = createDatabase({
      suppliers: [
        {
          _id: "suppliers-1",
          storeId: "stores-1",
          name: "East Market Stall",
          status: "active",
          createdByUserId: "openid-user-a",
          createdAt: "2026-05-02T10:00:00.000Z",
          updatedAt: "2026-05-02T10:00:00.000Z"
        } satisfies SupplierRecord
      ],
      products: [
        {
          _id: "products-1",
          storeId: "stores-1",
          supplierId: "suppliers-1",
          skuCode: "A102"
        }
      ]
    });

    const result = await disableSupplier(
      {
        supplierId: "suppliers-1"
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T13:00:00.000Z"
      }
    );

    expect(result.supplier.status).toBe("disabled");
    expect(database.collections.suppliers[0]?.status).toBe("disabled");
    expect(database.collections.products).toEqual([
      {
        _id: "products-1",
        storeId: "stores-1",
        supplierId: "suppliers-1",
        skuCode: "A102"
      }
    ]);
  });

  it("requires a current store member", async () => {
    const database = new MemoryDatabase();

    await expect(
      createSupplier(
        {
          name: "East Market Stall"
        },
        {
          database,
          getOpenId: () => "openid-unbound"
        }
      )
    ).rejects.toThrow("Current user is not bound to a store.");
  });

  it("normalizes and validates create supplier input", () => {
    expect(
      parseCreateSupplierInput({
        name: "  East Market Stall  ",
        note: "  gate 2  "
      })
    ).toEqual({
      name: "East Market Stall",
      note: "gate 2"
    });

    expect(() =>
      parseCreateSupplierInput({
        name: " "
      })
    ).toThrow("Supplier name is required.");
  });
});
