export interface QueryResult<TDocument> {
  data: TDocument[];
}

export interface CollectionQuery<TDocument> {
  limit(count: number): {
    get(): Promise<QueryResult<TDocument>>;
  };
}

export interface CollectionDocument<TDocument extends object> {
  update(update: { data: Partial<TDocument> }): Promise<UpdateResult>;
}

export interface CloudCollection<TDocument extends object> {
  add(document: TDocument): Promise<AddResult>;
  doc(id: string): CollectionDocument<TDocument>;
  where(filter: Record<string, unknown>): CollectionQuery<TDocument>;
}

export interface CloudTransaction {
  collection<TDocument extends object>(name: string): CloudCollection<TDocument>;
}

export interface CloudDatabase extends CloudTransaction {
  runTransaction<TResult>(
    runner: (transaction: CloudTransaction) => Promise<TResult>
  ): Promise<TResult>;
}

export interface AddResult {
  id?: string;
  _id?: string;
}

export interface UpdateResult {
  stats?: {
    updated?: number;
  };
}

export type OperatorRole = "owner" | "owner_wife";

export interface JoinByInviteCodeInput {
  inviteCode: string;
  operatorRole: OperatorRole;
}

export interface JoinByInviteCodeDependencies {
  database: CloudDatabase;
  getOpenId(): Promise<string> | string;
  now?: () => string;
}

export interface StoreRecord {
  _id: string;
  name: string;
  inviteCode: string;
  memberCount: number;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoreUpdateDocument {
  memberCount: number;
  updatedAt: string;
}

export interface StoreMemberCreateDocument {
  storeId: string;
  userId: string;
  openId: string;
  operatorRole: OperatorRole;
  joinMethod: "invite_code";
  joinedAt: string;
  status: "active";
}

export interface StoreMemberRecord {
  _id: string;
  storeId: string;
  userId: string;
  openId: string;
  operatorRole: OperatorRole;
  joinMethod: "created" | "invite_code";
  joinedAt: string;
  status: "active";
}

export interface OperationLogCreateDocument {
  storeId: string;
  targetType: "store";
  targetId: string;
  action: "create";
  summary: string;
  operatorUserId: string;
  operationTime: string;
}

export interface JoinByInviteCodeResult {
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
    operatorRole: OperatorRole;
    status: "active";
  };
  operationLogId: string;
}

export class JoinByInviteCodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JoinByInviteCodeError";
  }
}

export async function joinByInviteCode(
  input: JoinByInviteCodeInput,
  dependencies: JoinByInviteCodeDependencies
): Promise<JoinByInviteCodeResult> {
  const normalizedInput = normalizeJoinByInviteCodeInput(input);
  const openId = await dependencies.getOpenId();

  if (!openId) {
    throw new JoinByInviteCodeError("Missing trusted openid from cloud function runtime.");
  }

  const existingMember = await findActiveStoreMember(dependencies.database, openId);

  if (existingMember) {
    throw new JoinByInviteCodeError("Current user already belongs to a store.");
  }

  const now = dependencies.now ?? (() => new Date().toISOString());
  const timestamp = now();
  const userId = openId;

  return dependencies.database.runTransaction(async (transaction) => {
    const store = await findStoreByInviteCode(transaction, normalizedInput.inviteCode);

    if (!store) {
      throw new JoinByInviteCodeError("Invite code does not exist.");
    }

    const activeMembers = await findActiveStoreMembers(transaction, store._id);

    if (activeMembers.length >= 2 || store.memberCount >= 2) {
      throw new JoinByInviteCodeError("Store member limit has been reached.");
    }

    const duplicateMember = activeMembers.find((member) => member.openId === openId);

    if (duplicateMember) {
      throw new JoinByInviteCodeError("Current user already belongs to this store.");
    }

    const nextMemberCount = activeMembers.length + 1;
    await transaction
      .collection<StoreUpdateDocument>("stores")
      .doc(store._id)
      .update({
        data: {
          memberCount: nextMemberCount,
          updatedAt: timestamp
        }
      });

    const memberAddResult = await transaction
      .collection<StoreMemberCreateDocument>("storeMembers")
      .add({
        storeId: store._id,
        userId,
        openId,
        operatorRole: normalizedInput.operatorRole,
        joinMethod: "invite_code",
        joinedAt: timestamp,
        status: "active"
      });
    const memberId = readAddId(memberAddResult, "store member");

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId: store._id,
        targetType: "store",
        targetId: store._id,
        action: "create",
        summary: "join_store_by_invite_code",
        operatorUserId: userId,
        operationTime: timestamp
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    return {
      store: {
        id: store._id,
        name: store.name,
        inviteCode: store.inviteCode,
        memberCount: nextMemberCount
      },
      member: {
        id: memberId,
        storeId: store._id,
        userId,
        openId,
        operatorRole: normalizedInput.operatorRole,
        status: "active"
      },
      operationLogId
    };
  });
}

export function createJoinByInviteCodeHandler(dependencies: JoinByInviteCodeDependencies) {
  return async function joinByInviteCodeHandler(event: unknown): Promise<JoinByInviteCodeResult> {
    return joinByInviteCode(parseJoinByInviteCodeInput(event), dependencies);
  };
}

export function parseJoinByInviteCodeInput(event: unknown): JoinByInviteCodeInput {
  if (!isRecord(event)) {
    throw new JoinByInviteCodeError("Join store input must be an object.");
  }

  return normalizeJoinByInviteCodeInput({
    inviteCode: event.inviteCode,
    operatorRole: event.operatorRole
  });
}

async function findActiveStoreMember(
  database: CloudTransaction,
  openId: string
): Promise<StoreMemberRecord | undefined> {
  const result = await database
    .collection<StoreMemberRecord>("storeMembers")
    .where({
      openId,
      status: "active"
    })
    .limit(1)
    .get();

  return result.data[0];
}

async function findStoreByInviteCode(
  database: CloudTransaction,
  inviteCode: string
): Promise<StoreRecord | undefined> {
  const result = await database
    .collection<StoreRecord>("stores")
    .where({
      inviteCode
    })
    .limit(1)
    .get();

  return result.data[0];
}

async function findActiveStoreMembers(
  database: CloudTransaction,
  storeId: string
): Promise<StoreMemberRecord[]> {
  const result = await database
    .collection<StoreMemberRecord>("storeMembers")
    .where({
      storeId,
      status: "active"
    })
    .limit(2)
    .get();

  return result.data;
}

function normalizeJoinByInviteCodeInput(input: {
  inviteCode: unknown;
  operatorRole: unknown;
}): JoinByInviteCodeInput {
  if (typeof input.inviteCode !== "string") {
    throw new JoinByInviteCodeError("Invite code is required.");
  }

  const inviteCode = input.inviteCode.trim().toUpperCase();

  if (!inviteCode) {
    throw new JoinByInviteCodeError("Invite code is required.");
  }

  if (input.operatorRole !== "owner" && input.operatorRole !== "owner_wife") {
    throw new JoinByInviteCodeError("Operator role must be owner or owner_wife.");
  }

  return {
    inviteCode,
    operatorRole: input.operatorRole
  };
}

function readAddId(result: AddResult, label: string): string {
  const id = result.id ?? result._id;

  if (!id) {
    throw new JoinByInviteCodeError(`Missing created ${label} id.`);
  }

  return id;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
