const INVITE_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const INVITE_CODE_LENGTH = 6;
const MAX_INVITE_CODE_ATTEMPTS = 5;

export interface QueryResult<TDocument> {
  data: TDocument[];
}

export interface CollectionQuery<TDocument> {
  limit(count: number): {
    get(): Promise<QueryResult<TDocument>>;
  };
}

export interface CloudCollection<TDocument extends object> {
  add(document: TDocument): Promise<AddResult>;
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

export type OperatorRole = "owner" | "owner_wife";

export interface CreateStoreInput {
  name: string;
  operatorRole: OperatorRole;
}

export interface CreateStoreDependencies {
  database: CloudDatabase;
  getOpenId(): Promise<string> | string;
  generateInviteCode?: () => string;
  now?: () => string;
}

export interface StoreCreateDocument {
  name: string;
  inviteCode: string;
  memberCount: number;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface StoreRecord extends StoreCreateDocument {
  _id: string;
}

export interface StoreMemberCreateDocument {
  storeId: string;
  userId: string;
  openId: string;
  operatorRole: OperatorRole;
  joinMethod: "created";
  joinedAt: string;
  status: "active";
}

export interface StoreMemberRecord extends StoreMemberCreateDocument {
  _id: string;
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

export interface CreateStoreResult {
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

export class CreateStoreError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CreateStoreError";
  }
}

export async function createStore(
  input: CreateStoreInput,
  dependencies: CreateStoreDependencies
): Promise<CreateStoreResult> {
  const normalizedInput = normalizeCreateStoreInput(input);
  const openId = await dependencies.getOpenId();

  if (!openId) {
    throw new CreateStoreError("Missing trusted openid from cloud function runtime.");
  }

  const existingMember = await findActiveStoreMember(dependencies.database, openId);

  if (existingMember) {
    throw new CreateStoreError("Current user already belongs to a store.");
  }

  const now = dependencies.now ?? (() => new Date().toISOString());
  const generateInviteCode = dependencies.generateInviteCode ?? createInviteCode;
  const timestamp = now();
  const userId = openId;

  return dependencies.database.runTransaction(async (transaction) => {
    const inviteCode = await generateUniqueInviteCode(transaction, generateInviteCode);
    const storeAddResult = await transaction.collection<StoreCreateDocument>("stores").add({
      name: normalizedInput.name,
      inviteCode,
      memberCount: 1,
      createdByUserId: userId,
      createdAt: timestamp,
      updatedAt: timestamp
    });
    const storeId = readAddId(storeAddResult, "store");

    const memberAddResult = await transaction
      .collection<StoreMemberCreateDocument>("storeMembers")
      .add({
        storeId,
        userId,
        openId,
        operatorRole: normalizedInput.operatorRole,
        joinMethod: "created",
        joinedAt: timestamp,
        status: "active"
      });
    const memberId = readAddId(memberAddResult, "store member");

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId,
        targetType: "store",
        targetId: storeId,
        action: "create",
        summary: "create_store",
        operatorUserId: userId,
        operationTime: timestamp
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    return {
      store: {
        id: storeId,
        name: normalizedInput.name,
        inviteCode,
        memberCount: 1
      },
      member: {
        id: memberId,
        storeId,
        userId,
        openId,
        operatorRole: normalizedInput.operatorRole,
        status: "active"
      },
      operationLogId
    };
  });
}

export function createCreateStoreHandler(dependencies: CreateStoreDependencies) {
  return async function createStoreHandler(event: unknown): Promise<CreateStoreResult> {
    return createStore(parseCreateStoreInput(event), dependencies);
  };
}

export function parseCreateStoreInput(event: unknown): CreateStoreInput {
  if (!isRecord(event)) {
    throw new CreateStoreError("Create store input must be an object.");
  }

  return normalizeCreateStoreInput({
    name: event.name,
    operatorRole: event.operatorRole
  });
}

export function createInviteCode(): string {
  let code = "";

  for (let index = 0; index < INVITE_CODE_LENGTH; index += 1) {
    const randomIndex = Math.floor(Math.random() * INVITE_CODE_ALPHABET.length);
    code += INVITE_CODE_ALPHABET[randomIndex] ?? INVITE_CODE_ALPHABET[0];
  }

  return code;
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

async function generateUniqueInviteCode(
  transaction: CloudTransaction,
  generateInviteCode: () => string
): Promise<string> {
  for (let attempt = 0; attempt < MAX_INVITE_CODE_ATTEMPTS; attempt += 1) {
    const inviteCode = generateInviteCode();
    const existingStore = await transaction
      .collection<StoreRecord>("stores")
      .where({
        inviteCode
      })
      .limit(1)
      .get();

    if (!existingStore.data[0]) {
      return inviteCode;
    }
  }

  throw new CreateStoreError("Unable to generate a unique invite code.");
}

function normalizeCreateStoreInput(input: {
  name: unknown;
  operatorRole: unknown;
}): CreateStoreInput {
  if (typeof input.name !== "string") {
    throw new CreateStoreError("Store name is required.");
  }

  const name = input.name.trim();

  if (!name) {
    throw new CreateStoreError("Store name is required.");
  }

  if (input.operatorRole !== "owner" && input.operatorRole !== "owner_wife") {
    throw new CreateStoreError("Operator role must be owner or owner_wife.");
  }

  return {
    name,
    operatorRole: input.operatorRole
  };
}

function readAddId(result: AddResult, label: string): string {
  const id = result.id ?? result._id;

  if (!id) {
    throw new CreateStoreError(`Missing created ${label} id.`);
  }

  return id;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
