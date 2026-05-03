import { describe, expect, it } from "vitest";

import {
  addCustomDictionaryItem,
  listDictionaryOptions,
  parseAddCustomDictionaryItemInput,
  type AddResult,
  type CloudCollection,
  type CloudDatabase,
  type CloudTransaction,
  type CustomDictionaryRecord,
  type StoreMemberRecord
} from "../../cloudfunctions/dictionary/manage-dictionaries";

type CollectionName = "storeMembers" | "customDictionaries" | "operationLogs";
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
      customDictionaries: initial?.customDictionaries ?? [],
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
    ...initial
  });
}

describe("manage dictionaries", () => {
  it("returns default color and size options for a new store", async () => {
    const database = createDatabase();

    await expect(
      listDictionaryOptions(
        {
          dictionaryType: "color"
        },
        {
          database,
          getOpenId: () => "openid-user-a"
        }
      )
    ).resolves.toEqual([
      { dictionaryType: "color", value: "black", source: "default" },
      { dictionaryType: "color", value: "white", source: "default" },
      { dictionaryType: "color", value: "red", source: "default" },
      { dictionaryType: "color", value: "blue", source: "default" },
      { dictionaryType: "color", value: "green", source: "default" },
      { dictionaryType: "color", value: "gray", source: "default" },
      { dictionaryType: "color", value: "beige", source: "default" },
      { dictionaryType: "color", value: "khaki", source: "default" },
      { dictionaryType: "color", value: "pink", source: "default" },
      { dictionaryType: "color", value: "purple", source: "default" }
    ]);

    await expect(
      listDictionaryOptions(
        {
          dictionaryType: "size"
        },
        {
          database,
          getOpenId: () => "openid-user-a"
        }
      )
    ).resolves.toContainEqual({
      dictionaryType: "size",
      value: "XL",
      source: "default"
    });
  });

  it("adds a custom color and returns it in later option queries", async () => {
    const database = createDatabase();

    const result = await addCustomDictionaryItem(
      {
        dictionaryType: "color",
        value: "  coffee  "
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T14:00:00.000Z"
      }
    );

    expect(result).toEqual({
      option: {
        id: "customDictionaries-1",
        dictionaryType: "color",
        value: "coffee",
        source: "custom"
      },
      operationLogId: "operationLogs-1"
    });
    expect(database.collections.customDictionaries).toEqual([
      {
        _id: "customDictionaries-1",
        storeId: "stores-1",
        dictionaryType: "color",
        value: "coffee",
        enabled: true,
        createdByUserId: "openid-user-a",
        createdAt: "2026-05-02T14:00:00.000Z",
        updatedAt: "2026-05-02T14:00:00.000Z"
      } satisfies CustomDictionaryRecord
    ]);

    const options = await listDictionaryOptions(
      {
        dictionaryType: "color"
      },
      {
        database,
        getOpenId: () => "openid-user-a"
      }
    );

    expect(options).toContainEqual({
      id: "customDictionaries-1",
      dictionaryType: "color",
      value: "coffee",
      source: "custom"
    });
  });

  it("adds a custom size and normalizes it before reuse", async () => {
    const database = createDatabase();

    await addCustomDictionaryItem(
      {
        dictionaryType: "size",
        value: "  xxxxL  "
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T14:00:00.000Z"
      }
    );

    await expect(
      listDictionaryOptions(
        {
          dictionaryType: "size"
        },
        {
          database,
          getOpenId: () => "openid-user-a"
        }
      )
    ).resolves.toContainEqual({
      id: "customDictionaries-1",
      dictionaryType: "size",
      value: "XXXXL",
      source: "custom"
    });
  });

  it("keeps custom dictionary values isolated by store", async () => {
    const database = createDatabase({
      storeMembers: [
        {
          _id: "storeMembers-1",
          storeId: "stores-1",
          userId: "openid-user-a",
          openId: "openid-user-a",
          status: "active"
        } satisfies StoreMemberRecord,
        {
          _id: "storeMembers-2",
          storeId: "stores-2",
          userId: "openid-user-b",
          openId: "openid-user-b",
          status: "active"
        } satisfies StoreMemberRecord
      ],
      customDictionaries: [
        {
          _id: "customDictionaries-1",
          storeId: "stores-2",
          dictionaryType: "color",
          value: "coffee",
          enabled: true,
          createdByUserId: "openid-user-b",
          createdAt: "2026-05-02T14:00:00.000Z",
          updatedAt: "2026-05-02T14:00:00.000Z"
        } satisfies CustomDictionaryRecord
      ]
    });

    await expect(
      listDictionaryOptions(
        {
          dictionaryType: "color"
        },
        {
          database,
          getOpenId: () => "openid-user-a"
        }
      )
    ).resolves.not.toContainEqual({
      id: "customDictionaries-1",
      dictionaryType: "color",
      value: "coffee",
      source: "custom"
    });
  });

  it("rejects duplicate custom values and default preset duplicates", async () => {
    const database = createDatabase({
      customDictionaries: [
        {
          _id: "customDictionaries-1",
          storeId: "stores-1",
          dictionaryType: "color",
          value: "coffee",
          enabled: true,
          createdByUserId: "openid-user-a",
          createdAt: "2026-05-02T14:00:00.000Z",
          updatedAt: "2026-05-02T14:00:00.000Z"
        } satisfies CustomDictionaryRecord
      ]
    });

    await expect(
      addCustomDictionaryItem(
        {
          dictionaryType: "color",
          value: " Coffee "
        },
        {
          database,
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Dictionary value already exists.");

    await expect(
      addCustomDictionaryItem(
        {
          dictionaryType: "size",
          value: "xl"
        },
        {
          database,
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Dictionary value already exists.");
  });

  it("requires a current store member", async () => {
    const database = new MemoryDatabase();

    await expect(
      listDictionaryOptions(
        {
          dictionaryType: "color"
        },
        {
          database,
          getOpenId: () => "openid-unbound"
        }
      )
    ).rejects.toThrow("Current user is not bound to a store.");
  });

  it("normalizes and validates add custom dictionary input", () => {
    expect(
      parseAddCustomDictionaryItemInput({
        dictionaryType: "size",
        value: " xl "
      })
    ).toEqual({
      dictionaryType: "size",
      value: "XL"
    });

    expect(() =>
      parseAddCustomDictionaryItemInput({
        dictionaryType: "supplier",
        value: "foo"
      })
    ).toThrow("Dictionary type must be color or size.");
  });
});
