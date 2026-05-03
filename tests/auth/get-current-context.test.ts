import { describe, expect, it } from "vitest";

import {
  getCurrentContext,
  type CloudCollection,
  type CloudDatabase,
  type StoreDocument,
  type StoreMemberDocument
} from "../../cloudfunctions/auth/get-current-context";

class MemoryCollection<TDocument extends object> implements CloudCollection<TDocument> {
  constructor(private readonly documents: TDocument[]) {}

  where(filter: Record<string, unknown>) {
    const matched = this.documents.filter((document) =>
      Object.entries(filter).every(
        ([key, value]) => (document as Record<string, unknown>)[key] === value
      )
    );

    return {
      limit(count: number) {
        return {
          async get() {
            return {
              data: matched.slice(0, count)
            };
          }
        };
      }
    };
  }
}

class MemoryDatabase implements CloudDatabase {
  constructor(
    private readonly collections: {
      stores: StoreDocument[];
      storeMembers: StoreMemberDocument[];
    }
  ) {}

  collection<TDocument extends object>(name: string): CloudCollection<TDocument> {
    const documents = this.collections[name as keyof typeof this.collections] ?? [];

    return new MemoryCollection(documents as unknown as TDocument[]);
  }
}

describe("getCurrentContext", () => {
  it("returns unbound status when the current openid has no active store member", async () => {
    const context = await getCurrentContext({
      database: new MemoryDatabase({
        stores: [],
        storeMembers: []
      }),
      getOpenId: () => "openid-user-a"
    });

    expect(context).toEqual({
      status: "unbound",
      openId: "openid-user-a"
    });
  });

  it("returns the current store and member when the openid is bound", async () => {
    const context = await getCurrentContext({
      database: new MemoryDatabase({
        stores: [
          {
            _id: "store-1",
            name: "春风服装店",
            inviteCode: "ABCD12",
            memberCount: 2
          }
        ],
        storeMembers: [
          {
            _id: "member-1",
            storeId: "store-1",
            userId: "user-1",
            openId: "openid-user-a",
            operatorRole: "owner",
            status: "active"
          }
        ]
      }),
      getOpenId: () => "openid-user-a"
    });

    expect(context).toEqual({
      status: "bound",
      openId: "openid-user-a",
      userId: "user-1",
      store: {
        id: "store-1",
        name: "春风服装店",
        inviteCode: "ABCD12",
        memberCount: 2
      },
      member: {
        id: "member-1",
        storeId: "store-1",
        userId: "user-1",
        openId: "openid-user-a",
        operatorRole: "owner",
        status: "active"
      }
    });
  });

  it("uses the trusted runtime openid instead of client-supplied identity", async () => {
    const context = await getCurrentContext({
      database: new MemoryDatabase({
        stores: [
          {
            _id: "store-1",
            name: "春风服装店",
            inviteCode: "ABCD12",
            memberCount: 1
          }
        ],
        storeMembers: [
          {
            _id: "member-1",
            storeId: "store-1",
            userId: "user-1",
            openId: "trusted-openid",
            operatorRole: "owner_wife",
            status: "active"
          },
          {
            _id: "member-2",
            storeId: "store-2",
            userId: "user-2",
            openId: "client-forged-openid",
            operatorRole: "owner",
            status: "active"
          }
        ]
      }),
      getOpenId: () => "trusted-openid"
    });

    expect(context.status).toBe("bound");
    expect(context.openId).toBe("trusted-openid");
    expect(context.status === "bound" ? context.member.id : undefined).toBe("member-1");
  });
});
