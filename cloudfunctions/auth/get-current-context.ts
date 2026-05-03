export interface QueryResult<TDocument> {
  data: TDocument[];
}

export interface CollectionQuery<TDocument> {
  limit(count: number): {
    get(): Promise<QueryResult<TDocument>>;
  };
}

export interface CloudCollection<TDocument> {
  where(filter: Record<string, unknown>): CollectionQuery<TDocument>;
}

export interface CloudDatabase {
  collection<TDocument extends object>(name: string): CloudCollection<TDocument>;
}

export interface StoreDocument {
  _id: string;
  name: string;
  inviteCode: string;
  memberCount: number;
}

export interface StoreMemberDocument {
  _id: string;
  storeId: string;
  userId: string;
  openId: string;
  operatorRole: "owner" | "owner_wife";
  status: "active" | "exited";
}

export interface BoundCurrentUserContext {
  status: "bound";
  openId: string;
  userId: string;
  store: {
    id: string;
    name: string;
    inviteCode: string;
    memberCount: number;
  };
  member: {
    id: string;
    storeId: string;
    userId: string;
    openId: string;
    operatorRole: "owner" | "owner_wife";
    status: "active";
  };
}

export interface UnboundCurrentUserContext {
  status: "unbound";
  openId: string;
}

export type CurrentUserContext = BoundCurrentUserContext | UnboundCurrentUserContext;

export class CurrentContextError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CurrentContextError";
  }
}

export interface GetCurrentContextDependencies {
  database: CloudDatabase;
  getOpenId(): Promise<string> | string;
}

export async function getCurrentContext(
  dependencies: GetCurrentContextDependencies
): Promise<CurrentUserContext> {
  const openId = await dependencies.getOpenId();

  if (!openId) {
    throw new CurrentContextError("Missing trusted openid from cloud function runtime.");
  }

  const member = await findActiveStoreMember(dependencies.database, openId);

  if (!member) {
    return {
      status: "unbound",
      openId
    };
  }

  const store = await findStoreById(dependencies.database, member.storeId);

  if (!store) {
    throw new CurrentContextError("Active store member points to a missing store.");
  }

  return {
    status: "bound",
    openId,
    userId: member.userId,
    store: {
      id: store._id,
      name: store.name,
      inviteCode: store.inviteCode,
      memberCount: store.memberCount
    },
    member: {
      id: member._id,
      storeId: member.storeId,
      userId: member.userId,
      openId: member.openId,
      operatorRole: member.operatorRole,
      status: "active"
    }
  };
}

export function createGetCurrentContextHandler(dependencies: GetCurrentContextDependencies) {
  return async function getCurrentContextHandler(): Promise<CurrentUserContext> {
    return getCurrentContext(dependencies);
  };
}

async function findActiveStoreMember(
  database: CloudDatabase,
  openId: string
): Promise<StoreMemberDocument | undefined> {
  const result = await database
    .collection<StoreMemberDocument>("storeMembers")
    .where({
      openId,
      status: "active"
    })
    .limit(1)
    .get();

  return result.data[0];
}

async function findStoreById(
  database: CloudDatabase,
  storeId: string
): Promise<StoreDocument | undefined> {
  const result = await database
    .collection<StoreDocument>("stores")
    .where({
      _id: storeId
    })
    .limit(1)
    .get();

  return result.data[0];
}
