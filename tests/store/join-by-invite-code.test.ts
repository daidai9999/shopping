import { describe, expect, it } from "vitest";

import {
  joinByInviteCode,
  parseJoinByInviteCodeInput,
  type AddResult,
  type CloudCollection,
  type CloudDatabase,
  type CloudTransaction,
  type StoreMemberRecord,
  type StoreRecord
} from "../../cloudfunctions/store/join-by-invite-code";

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

function createStoreWithCreator(): MemoryDatabase {
  return new MemoryDatabase({
    stores: [
      {
        _id: "stores-1",
        name: "Spring Apparel",
        inviteCode: "ABCD12",
        memberCount: 1,
        createdByUserId: "openid-user-a",
        createdAt: "2026-05-02T09:00:00.000Z",
        updatedAt: "2026-05-02T09:00:00.000Z"
      } satisfies StoreRecord
    ],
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
}

describe("joinByInviteCode", () => {
  it("lets a second user join a store through a valid invite code", async () => {
    const database = createStoreWithCreator();

    const result = await joinByInviteCode(
      {
        inviteCode: "ABCD12",
        operatorRole: "owner_wife"
      },
      {
        database,
        getOpenId: () => "openid-user-b",
        now: () => "2026-05-02T10:00:00.000Z"
      }
    );

    expect(result).toEqual({
      store: {
        id: "stores-1",
        name: "Spring Apparel",
        inviteCode: "ABCD12",
        memberCount: 2
      },
      member: {
        id: "storeMembers-2",
        storeId: "stores-1",
        userId: "openid-user-b",
        openId: "openid-user-b",
        operatorRole: "owner_wife",
        status: "active"
      },
      operationLogId: "operationLogs-1"
    });

    expect(database.collections.stores[0]?.memberCount).toBe(2);
    expect(database.collections.storeMembers[1]).toEqual({
      _id: "storeMembers-2",
      storeId: "stores-1",
      userId: "openid-user-b",
      openId: "openid-user-b",
      operatorRole: "owner_wife",
      joinMethod: "invite_code",
      joinedAt: "2026-05-02T10:00:00.000Z",
      status: "active"
    } satisfies StoreMemberRecord);
    expect(database.collections.operationLogs).toEqual([
      {
        _id: "operationLogs-1",
        storeId: "stores-1",
        targetType: "store",
        targetId: "stores-1",
        action: "create",
        summary: "join_store_by_invite_code",
        operatorUserId: "openid-user-b",
        operationTime: "2026-05-02T10:00:00.000Z"
      }
    ]);
  });

  it("rejects a missing invite code", async () => {
    await expect(
      joinByInviteCode(
        {
          inviteCode: "ZZZZ99",
          operatorRole: "owner"
        },
        {
          database: createStoreWithCreator(),
          getOpenId: () => "openid-user-b"
        }
      )
    ).rejects.toThrow("Invite code does not exist.");
  });

  it("rejects a third user when the store already has two active members", async () => {
    const database = createStoreWithCreator();
    const store = database.collections.stores[0];

    if (!store) {
      throw new Error("Expected seeded store.");
    }

    store.memberCount = 2;
    database.collections.storeMembers.push({
      _id: "storeMembers-2",
      storeId: "stores-1",
      userId: "openid-user-b",
      openId: "openid-user-b",
      operatorRole: "owner_wife",
      joinMethod: "invite_code",
      joinedAt: "2026-05-02T10:00:00.000Z",
      status: "active"
    } satisfies StoreMemberRecord);

    await expect(
      joinByInviteCode(
        {
          inviteCode: "ABCD12",
          operatorRole: "owner"
        },
        {
          database,
          getOpenId: () => "openid-user-c"
        }
      )
    ).rejects.toThrow("Store member limit has been reached.");

    expect(database.collections.storeMembers).toHaveLength(2);
  });

  it("rejects an already bound user before applying another invite code", async () => {
    const database = createStoreWithCreator();

    await expect(
      joinByInviteCode(
        {
          inviteCode: "ABCD12",
          operatorRole: "owner_wife"
        },
        {
          database,
          getOpenId: () => "openid-user-a"
        }
      )
    ).rejects.toThrow("Current user already belongs to a store.");

    expect(database.collections.storeMembers).toHaveLength(1);
  });

  it("returns the same store context both members will resolve to", async () => {
    const database = createStoreWithCreator();

    const result = await joinByInviteCode(
      {
        inviteCode: "ABCD12",
        operatorRole: "owner_wife"
      },
      {
        database,
        getOpenId: () => "openid-user-b",
        now: () => "2026-05-02T10:00:00.000Z"
      }
    );

    const storeIds = database.collections.storeMembers.map((member) => member.storeId);

    expect(storeIds).toEqual(["stores-1", "stores-1"]);
    expect(result.store.id).toBe("stores-1");
  });

  it("normalizes and validates join input", () => {
    expect(
      parseJoinByInviteCodeInput({
        inviteCode: " abcd12 ",
        operatorRole: "owner"
      })
    ).toEqual({
      inviteCode: "ABCD12",
      operatorRole: "owner"
    });

    expect(() =>
      parseJoinByInviteCodeInput({
        inviteCode: "ABCD12",
        operatorRole: "manager"
      })
    ).toThrow("Operator role must be owner or owner_wife.");
  });
});
