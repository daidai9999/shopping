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

export type SupplierStatus = "active" | "disabled";

export interface StoreMemberRecord {
  _id: string;
  storeId: string;
  userId: string;
  openId: string;
  status: "active";
}

export interface SupplierCreateDocument {
  storeId: string;
  name: string;
  note?: string;
  status: "active";
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface SupplierRecord {
  _id: string;
  storeId: string;
  name: string;
  note?: string;
  status: SupplierStatus;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface OperationLogCreateDocument {
  storeId: string;
  targetType: "supplier";
  targetId: string;
  action: "create" | "update";
  summary: string;
  operatorUserId: string;
  operationTime: string;
}

export interface SupplierDependencies {
  database: CloudDatabase;
  getOpenId(): Promise<string> | string;
  now?: () => string;
}

export interface CreateSupplierInput {
  name: string;
  note?: string;
}

export interface UpdateSupplierInput {
  supplierId: string;
  name?: string;
  note?: string;
}

export interface DisableSupplierInput {
  supplierId: string;
}

export interface ListSuppliersInput {
  includeDisabled?: boolean;
}

export interface SupplierResult {
  id: string;
  storeId: string;
  name: string;
  note?: string;
  status: SupplierStatus;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface MutateSupplierResult {
  supplier: SupplierResult;
  operationLogId: string;
}

export class SupplierError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SupplierError";
  }
}

export async function createSupplier(
  input: CreateSupplierInput,
  dependencies: SupplierDependencies
): Promise<MutateSupplierResult> {
  const normalizedInput = normalizeCreateSupplierInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    await assertSupplierNameAvailable(transaction, context.member.storeId, normalizedInput.name);

    const supplierAddResult = await transaction
      .collection<SupplierCreateDocument>("suppliers")
      .add({
        storeId: context.member.storeId,
        name: normalizedInput.name,
        ...(normalizedInput.note === undefined ? {} : { note: normalizedInput.note }),
        status: "active",
        createdByUserId: context.member.userId,
        createdAt: timestamp,
        updatedAt: timestamp
      });
    const supplierId = readAddId(supplierAddResult, "supplier");

    const operationLogId = await writeSupplierOperationLog(transaction, {
      storeId: context.member.storeId,
      targetId: supplierId,
      action: "create",
      summary: "create_supplier",
      operatorUserId: context.member.userId,
      operationTime: timestamp
    });

    return {
      supplier: {
        id: supplierId,
        storeId: context.member.storeId,
        name: normalizedInput.name,
        ...(normalizedInput.note === undefined ? {} : { note: normalizedInput.note }),
        status: "active",
        createdByUserId: context.member.userId,
        createdAt: timestamp,
        updatedAt: timestamp
      },
      operationLogId
    };
  });
}

export async function listSuppliers(
  input: ListSuppliersInput,
  dependencies: SupplierDependencies
): Promise<SupplierResult[]> {
  const context = await getCurrentMemberContext(dependencies);
  const includeDisabled = input.includeDisabled === true;
  const filter: Record<string, unknown> = {
    storeId: context.member.storeId
  };

  if (!includeDisabled) {
    filter.status = "active";
  }

  const result = await dependencies.database
    .collection<SupplierRecord>("suppliers")
    .where(filter)
    .limit(100)
    .get();

  return result.data.map(mapSupplierRecord);
}

export async function updateSupplier(
  input: UpdateSupplierInput,
  dependencies: SupplierDependencies
): Promise<MutateSupplierResult> {
  const normalizedInput = normalizeUpdateSupplierInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    const supplier = await findSupplierById(
      transaction,
      context.member.storeId,
      normalizedInput.supplierId
    );

    if (!supplier) {
      throw new SupplierError("Supplier does not exist in current store.");
    }

    if (normalizedInput.name !== undefined && normalizedInput.name !== supplier.name) {
      await assertSupplierNameAvailable(
        transaction,
        context.member.storeId,
        normalizedInput.name,
        supplier._id
      );
    }

    const updateData: Partial<SupplierRecord> = {
      updatedAt: timestamp
    };

    if (normalizedInput.name !== undefined) {
      updateData.name = normalizedInput.name;
    }

    if ("note" in normalizedInput) {
      updateData.note = normalizedInput.note;
    }

    await transaction.collection<SupplierRecord>("suppliers").doc(supplier._id).update({
      data: updateData
    });

    const operationLogId = await writeSupplierOperationLog(transaction, {
      storeId: context.member.storeId,
      targetId: supplier._id,
      action: "update",
      summary: "update_supplier",
      operatorUserId: context.member.userId,
      operationTime: timestamp
    });

    return {
      supplier: mapSupplierRecord({
        ...supplier,
        ...updateData,
        updatedAt: timestamp
      }),
      operationLogId
    };
  });
}

export async function disableSupplier(
  input: DisableSupplierInput,
  dependencies: SupplierDependencies
): Promise<MutateSupplierResult> {
  const normalizedInput = normalizeDisableSupplierInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    const supplier = await findSupplierById(
      transaction,
      context.member.storeId,
      normalizedInput.supplierId
    );

    if (!supplier) {
      throw new SupplierError("Supplier does not exist in current store.");
    }

    await transaction
      .collection<SupplierRecord>("suppliers")
      .doc(supplier._id)
      .update({
        data: {
          status: "disabled",
          updatedAt: timestamp
        }
      });

    const operationLogId = await writeSupplierOperationLog(transaction, {
      storeId: context.member.storeId,
      targetId: supplier._id,
      action: "update",
      summary: "disable_supplier",
      operatorUserId: context.member.userId,
      operationTime: timestamp
    });

    return {
      supplier: mapSupplierRecord({
        ...supplier,
        status: "disabled",
        updatedAt: timestamp
      }),
      operationLogId
    };
  });
}

export function createSupplierHandler(dependencies: SupplierDependencies) {
  return async function supplierHandler(event: unknown) {
    if (!isRecord(event)) {
      throw new SupplierError("Supplier input must be an object.");
    }

    switch (event.action) {
      case "createSupplier":
        return createSupplier(parseCreateSupplierInput(event), dependencies);
      case "listSuppliers":
        return listSuppliers(parseListSuppliersInput(event), dependencies);
      case "updateSupplier":
        return updateSupplier(parseUpdateSupplierInput(event), dependencies);
      case "disableSupplier":
        return disableSupplier(parseDisableSupplierInput(event), dependencies);
      default:
        throw new SupplierError("Unsupported supplier action.");
    }
  };
}

export function parseCreateSupplierInput(event: unknown): CreateSupplierInput {
  if (!isRecord(event)) {
    throw new SupplierError("Create supplier input must be an object.");
  }

  return normalizeCreateSupplierInput({
    name: event.name,
    note: event.note
  });
}

export function parseUpdateSupplierInput(event: unknown): UpdateSupplierInput {
  if (!isRecord(event)) {
    throw new SupplierError("Update supplier input must be an object.");
  }

  return normalizeUpdateSupplierInput({
    supplierId: event.supplierId,
    name: event.name,
    note: event.note
  });
}

export function parseDisableSupplierInput(event: unknown): DisableSupplierInput {
  if (!isRecord(event)) {
    throw new SupplierError("Disable supplier input must be an object.");
  }

  return normalizeDisableSupplierInput({
    supplierId: event.supplierId
  });
}

export function parseListSuppliersInput(event: unknown): ListSuppliersInput {
  if (!isRecord(event)) {
    throw new SupplierError("List suppliers input must be an object.");
  }

  return {
    includeDisabled: event.includeDisabled === true
  };
}

async function getCurrentMemberContext(dependencies: SupplierDependencies): Promise<{
  openId: string;
  member: StoreMemberRecord;
}> {
  const openId = await dependencies.getOpenId();

  if (!openId) {
    throw new SupplierError("Missing trusted openid from cloud function runtime.");
  }

  const result = await dependencies.database
    .collection<StoreMemberRecord>("storeMembers")
    .where({
      openId,
      status: "active"
    })
    .limit(1)
    .get();
  const member = result.data[0];

  if (!member) {
    throw new SupplierError("Current user is not bound to a store.");
  }

  return {
    openId,
    member
  };
}

async function assertSupplierNameAvailable(
  database: CloudTransaction,
  storeId: string,
  name: string,
  currentSupplierId?: string
): Promise<void> {
  const result = await database
    .collection<SupplierRecord>("suppliers")
    .where({
      storeId,
      name
    })
    .limit(1)
    .get();
  const existingSupplier = result.data[0];

  if (existingSupplier && existingSupplier._id !== currentSupplierId) {
    throw new SupplierError("Supplier name already exists in current store.");
  }
}

async function findSupplierById(
  database: CloudTransaction,
  storeId: string,
  supplierId: string
): Promise<SupplierRecord | undefined> {
  const result = await database
    .collection<SupplierRecord>("suppliers")
    .where({
      _id: supplierId,
      storeId
    })
    .limit(1)
    .get();

  return result.data[0];
}

async function writeSupplierOperationLog(
  transaction: CloudTransaction,
  log: Omit<OperationLogCreateDocument, "targetType">
): Promise<string> {
  const operationLogAddResult = await transaction
    .collection<OperationLogCreateDocument>("operationLogs")
    .add({
      ...log,
      targetType: "supplier"
    });

  return readAddId(operationLogAddResult, "operation log");
}

function normalizeCreateSupplierInput(input: {
  name: unknown;
  note?: unknown;
}): CreateSupplierInput {
  return {
    name: normalizeSupplierName(input.name),
    ...normalizeOptionalNote(input.note)
  };
}

function normalizeUpdateSupplierInput(input: {
  supplierId: unknown;
  name?: unknown;
  note?: unknown;
}): UpdateSupplierInput {
  if (typeof input.supplierId !== "string" || !input.supplierId.trim()) {
    throw new SupplierError("Supplier id is required.");
  }

  const normalized: UpdateSupplierInput = {
    supplierId: input.supplierId.trim()
  };

  if (input.name !== undefined) {
    normalized.name = normalizeSupplierName(input.name);
  }

  if (input.note !== undefined) {
    Object.assign(normalized, normalizeOptionalNote(input.note));
  }

  if (normalized.name === undefined && !("note" in normalized)) {
    throw new SupplierError("At least one supplier field must be provided.");
  }

  return normalized;
}

function normalizeDisableSupplierInput(input: { supplierId: unknown }): DisableSupplierInput {
  if (typeof input.supplierId !== "string" || !input.supplierId.trim()) {
    throw new SupplierError("Supplier id is required.");
  }

  return {
    supplierId: input.supplierId.trim()
  };
}

function normalizeSupplierName(value: unknown): string {
  if (typeof value !== "string") {
    throw new SupplierError("Supplier name is required.");
  }

  const name = value.trim();

  if (!name) {
    throw new SupplierError("Supplier name is required.");
  }

  return name;
}

function normalizeOptionalNote(value: unknown): { note?: string } {
  if (value === undefined || value === null) {
    return {};
  }

  if (typeof value !== "string") {
    throw new SupplierError("Supplier note must be a string.");
  }

  const note = value.trim();

  return note ? { note } : { note: "" };
}

function mapSupplierRecord(supplier: SupplierRecord): SupplierResult {
  return {
    id: supplier._id,
    storeId: supplier.storeId,
    name: supplier.name,
    ...(supplier.note === undefined ? {} : { note: supplier.note }),
    status: supplier.status,
    createdByUserId: supplier.createdByUserId,
    createdAt: supplier.createdAt,
    updatedAt: supplier.updatedAt
  };
}

function getTimestamp(dependencies: SupplierDependencies): string {
  const now = dependencies.now ?? (() => new Date().toISOString());

  return now();
}

function readAddId(result: AddResult, label: string): string {
  const id = result.id ?? result._id;

  if (!id) {
    throw new SupplierError(`Missing created ${label} id.`);
  }

  return id;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
