import { describe, expect, it } from "vitest";

import {
  createStore,
  parseCreateStoreInput,
  type AddResult,
  type CloudCollection,
  type CloudDatabase,
  type CloudTransaction,
  type StoreMemberRecord,
  type StoreRecord
} from "../../cloudfunctions/store/create-store";

type CollectionName = "stores" | "storeMembers" | "operationLogs";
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
      stores: initial?.stores ?? [],
      storeMembers: initial?.storeMembers ?? [],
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

describe("createStore", () => {
  it("creates a store, first member, invite code, and operation log for a new user", async () => {
    const database = new MemoryDatabase();

    const result = await createStore(
      {
        name: "Spring Apparel",
        operatorRole: "owner"
      },
      {
        database,
        getOpenId: () => "openid-user-a",
        generateInviteCode: () => "ABCD12",
        now: () => "2026-05-02T09:00:00.000Z"
      }
    );

    expect(result).toEqual({
      store: {
        id: "stores-1",
        name: "Spring Apparel",
        inviteCode: "ABCD12",
        memberCount: 1
      },
      member: {
        id: "storeMembers-1",
        storeId: "stores-1",
        userId: "openid-user-a",
        openId: "openid-user-a",
        operatorRole: "owner",
        status: "active"
      },
      operationLogId: "operationLogs-1"
    });

    expect(database.collections.stores).toEqual([
      {
        _id: "stores-1",
        name: "Spring Apparel",
        inviteCode: "ABCD12",
        memberCount: 1,
        createdByUserId: "openid-user-a",
        createdAt: "2026-05-02T09:00:00.000Z",
        updatedAt: "2026-05-02T09:00:00.000Z"
      } satisfies StoreRecord
    ]);
    expect(database.collections.storeMembers).toEqual([
      {
        _id: "storeMembers-1",
        storeId: "stores-1",
        userId: "openid-user-a",
        openId: "openid-user-a",
        operatorRole: "owner",
        joinMethod: "created",
        joinedAt: "2026-05-02T09:00:00.000Z",
        status: "active"
      } satisfies StoreMemberRecord
    ]);
    expect(database.collections.operationLogs).toEqual([
      {
        _id: "operationLogs-1",
        storeId: "stores-1",
        targetType: "store",
        targetId: "stores-1",
        action: "create",
        summary: "create_store",
        operatorUserId: "openid-user-a",
        operationTime: "2026-05-02T09:00:00.000Z"
      }
    ]);
  });

  it("rejects creation when the current user already has an active store member", async () => {
    const database = new MemoryDatabase({
      stores: [],
      storeMembers: [
        {
          _id: "storeMembers-1",
          storeId: "stores-1",
          userId: "openid-user-a",
          openId: "openid-user-a",
          operatorRole: "owner",
          joinMethod: "created",
          joinedAt: "2026-05-02T09:00:00.000Z",
          status: "active"
        } satisfies StoreMemberRecord
      ],
      operationLogs: []
    });

    await expect(
      createStore(
        {
          name: "Second Store",
          operatorRole: "owner_wife"
        },
        {
          database,
          getOpenId: () => "openid-user-a",
          generateInviteCode: () => "EFGH34",
          now: () => "2026-05-02T10:00:00.000Z"
        }
      )
    ).rejects.toThrow("Current user already belongs to a store.");

    expect(database.collections.stores).toEqual([]);
    expect(database.collections.operationLogs).toEqual([]);
  });

  it("generates another invite code when the first generated code already exists", async () => {
    const database = new MemoryDatabase({
      stores: [
        {
          _id: "stores-1",
          name: "Existing Store",
          inviteCode: "ABCD12",
          memberCount: 1,
          createdByUserId: "openid-existing",
          createdAt: "2026-05-02T08:00:00.000Z",
          updatedAt: "2026-05-02T08:00:00.000Z"
        } satisfies StoreRecord
      ],
      storeMembers: [],
      operationLogs: []
    });
    const inviteCodes = ["ABCD12", "EFGH34"];

    const result = await createStore(
      {
        name: "New Store",
        operatorRole: "owner_wife"
      },
      {
        database,
        getOpenId: () => "openid-user-b",
        generateInviteCode: () => inviteCodes.shift() ?? "ZZZZ99",
        now: () => "2026-05-02T11:00:00.000Z"
      }
    );

    expect(result.store.inviteCode).toBe("EFGH34");
    expect(database.collections.stores[1]?.inviteCode).toBe("EFGH34");
  });

  it("normalizes and validates create store input", () => {
    expect(
      parseCreateStoreInput({
        name: "  Spring Apparel  ",
        operatorRole: "owner"
      })
    ).toEqual({
      name: "Spring Apparel",
      operatorRole: "owner"
    });

    expect(() =>
      parseCreateStoreInput({
        name: "Spring Apparel",
        operatorRole: "manager"
      })
    ).toThrow("Operator role must be owner or owner_wife.");
  });
});
