const CUSTOM_DICTIONARY_TYPE = {
  COLOR: "color",
  SIZE: "size"
} as const;

const DEFAULT_COLOR_VALUES = [
  "black",
  "white",
  "red",
  "blue",
  "green",
  "gray",
  "beige",
  "khaki",
  "pink",
  "purple"
] as const;

const DEFAULT_SIZE_VALUES = ["S", "M", "L", "XL", "XXL", "XXXL", "one_size"] as const;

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

export type DictionaryType = "color" | "size";
export type DictionarySource = "default" | "custom";

export interface StoreMemberRecord {
  _id: string;
  storeId: string;
  userId: string;
  openId: string;
  status: "active";
}

export interface CustomDictionaryCreateDocument {
  storeId: string;
  dictionaryType: DictionaryType;
  value: string;
  enabled: true;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomDictionaryRecord {
  _id: string;
  storeId: string;
  dictionaryType: DictionaryType;
  value: string;
  enabled: boolean;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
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

export interface DictionaryDependencies {
  database: CloudDatabase;
  getOpenId(): Promise<string> | string;
  now?: () => string;
}

export interface ListDictionaryOptionsInput {
  dictionaryType: DictionaryType;
}

export interface AddCustomDictionaryItemInput {
  dictionaryType: DictionaryType;
  value: string;
}

export interface DictionaryOptionResult {
  id?: string;
  dictionaryType: DictionaryType;
  value: string;
  source: DictionarySource;
}

export interface AddCustomDictionaryItemResult {
  option: DictionaryOptionResult & {
    id: string;
    source: "custom";
  };
  operationLogId: string;
}

export class DictionaryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DictionaryError";
  }
}

export async function listDictionaryOptions(
  input: ListDictionaryOptionsInput,
  dependencies: DictionaryDependencies
): Promise<DictionaryOptionResult[]> {
  const normalizedInput = normalizeListDictionaryOptionsInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const customItems = await findCustomDictionaryItems(
    dependencies.database,
    context.member.storeId,
    normalizedInput.dictionaryType,
    true
  );

  return [
    ...getDefaultOptions(normalizedInput.dictionaryType),
    ...customItems.map(mapCustomDictionaryRecord)
  ];
}

export async function addCustomDictionaryItem(
  input: AddCustomDictionaryItemInput,
  dependencies: DictionaryDependencies
): Promise<AddCustomDictionaryItemResult> {
  const normalizedInput = normalizeAddCustomDictionaryItemInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    await assertDictionaryValueAvailable(
      transaction,
      context.member.storeId,
      normalizedInput.dictionaryType,
      normalizedInput.value
    );

    const addResult = await transaction
      .collection<CustomDictionaryCreateDocument>("customDictionaries")
      .add({
        storeId: context.member.storeId,
        dictionaryType: normalizedInput.dictionaryType,
        value: normalizedInput.value,
        enabled: true,
        createdByUserId: context.member.userId,
        createdAt: timestamp,
        updatedAt: timestamp
      });
    const itemId = readAddId(addResult, "custom dictionary item");

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId: context.member.storeId,
        targetType: "store",
        targetId: context.member.storeId,
        action: "create",
        summary: `create_custom_${normalizedInput.dictionaryType}`,
        operatorUserId: context.member.userId,
        operationTime: timestamp
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    return {
      option: {
        id: itemId,
        dictionaryType: normalizedInput.dictionaryType,
        value: normalizedInput.value,
        source: "custom"
      },
      operationLogId
    };
  });
}

export function createDictionaryHandler(dependencies: DictionaryDependencies) {
  return async function dictionaryHandler(event: unknown) {
    if (!isRecord(event)) {
      throw new DictionaryError("Dictionary input must be an object.");
    }

    switch (event.action) {
      case "listDictionaryOptions":
        return listDictionaryOptions(parseListDictionaryOptionsInput(event), dependencies);
      case "addCustomDictionaryItem":
        return addCustomDictionaryItem(parseAddCustomDictionaryItemInput(event), dependencies);
      default:
        throw new DictionaryError("Unsupported dictionary action.");
    }
  };
}

export function parseListDictionaryOptionsInput(event: unknown): ListDictionaryOptionsInput {
  if (!isRecord(event)) {
    throw new DictionaryError("List dictionary input must be an object.");
  }

  return normalizeListDictionaryOptionsInput({
    dictionaryType: event.dictionaryType
  });
}

export function parseAddCustomDictionaryItemInput(event: unknown): AddCustomDictionaryItemInput {
  if (!isRecord(event)) {
    throw new DictionaryError("Add custom dictionary input must be an object.");
  }

  return normalizeAddCustomDictionaryItemInput({
    dictionaryType: event.dictionaryType,
    value: event.value
  });
}

async function getCurrentMemberContext(dependencies: DictionaryDependencies): Promise<{
  openId: string;
  member: StoreMemberRecord;
}> {
  const openId = await dependencies.getOpenId();

  if (!openId) {
    throw new DictionaryError("Missing trusted openid from cloud function runtime.");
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
    throw new DictionaryError("Current user is not bound to a store.");
  }

  return {
    openId,
    member
  };
}

async function assertDictionaryValueAvailable(
  database: CloudTransaction,
  storeId: string,
  dictionaryType: DictionaryType,
  value: string
): Promise<void> {
  const normalizedValueKey = createValueKey(value);
  const duplicateDefault = getDefaultValues(dictionaryType).some(
    (defaultValue) => createValueKey(defaultValue) === normalizedValueKey
  );

  if (duplicateDefault) {
    throw new DictionaryError("Dictionary value already exists.");
  }

  const customItems = await findCustomDictionaryItems(database, storeId, dictionaryType);
  const duplicateCustom = customItems.some(
    (item) => createValueKey(item.value) === normalizedValueKey
  );

  if (duplicateCustom) {
    throw new DictionaryError("Dictionary value already exists.");
  }
}

async function findCustomDictionaryItems(
  database: CloudTransaction,
  storeId: string,
  dictionaryType: DictionaryType,
  enabled?: boolean
): Promise<CustomDictionaryRecord[]> {
  const filter: Record<string, unknown> = {
    storeId,
    dictionaryType
  };

  if (enabled !== undefined) {
    filter.enabled = enabled;
  }

  const result = await database
    .collection<CustomDictionaryRecord>("customDictionaries")
    .where(filter)
    .limit(100)
    .get();

  return result.data;
}

function normalizeListDictionaryOptionsInput(input: {
  dictionaryType: unknown;
}): ListDictionaryOptionsInput {
  return {
    dictionaryType: normalizeDictionaryType(input.dictionaryType)
  };
}

function normalizeAddCustomDictionaryItemInput(input: {
  dictionaryType: unknown;
  value: unknown;
}): AddCustomDictionaryItemInput {
  const dictionaryType = normalizeDictionaryType(input.dictionaryType);

  return {
    dictionaryType,
    value: normalizeDictionaryValue(dictionaryType, input.value)
  };
}

function normalizeDictionaryType(value: unknown): DictionaryType {
  if (value === CUSTOM_DICTIONARY_TYPE.COLOR) {
    return CUSTOM_DICTIONARY_TYPE.COLOR;
  }

  if (value === CUSTOM_DICTIONARY_TYPE.SIZE) {
    return CUSTOM_DICTIONARY_TYPE.SIZE;
  }

  throw new DictionaryError("Dictionary type must be color or size.");
}

function normalizeDictionaryValue(dictionaryType: DictionaryType, value: unknown): string {
  if (typeof value !== "string") {
    throw new DictionaryError("Dictionary value is required.");
  }

  const normalizedValue = value.trim();

  if (!normalizedValue) {
    throw new DictionaryError("Dictionary value is required.");
  }

  if (dictionaryType === CUSTOM_DICTIONARY_TYPE.SIZE) {
    return normalizedValue.toUpperCase();
  }

  return normalizedValue;
}

function getDefaultOptions(dictionaryType: DictionaryType): DictionaryOptionResult[] {
  return getDefaultValues(dictionaryType).map((value) => ({
    dictionaryType,
    value,
    source: "default"
  }));
}

function getDefaultValues(dictionaryType: DictionaryType): readonly string[] {
  return dictionaryType === CUSTOM_DICTIONARY_TYPE.COLOR
    ? DEFAULT_COLOR_VALUES
    : DEFAULT_SIZE_VALUES;
}

function mapCustomDictionaryRecord(item: CustomDictionaryRecord): DictionaryOptionResult {
  return {
    id: item._id,
    dictionaryType: item.dictionaryType,
    value: item.value,
    source: "custom"
  };
}

function getTimestamp(dependencies: DictionaryDependencies): string {
  const now = dependencies.now ?? (() => new Date().toISOString());

  return now();
}

function createValueKey(value: string): string {
  return value.trim().toLowerCase();
}

function readAddId(result: AddResult, label: string): string {
  const id = result.id ?? result._id;

  if (!id) {
    throw new DictionaryError(`Missing created ${label} id.`);
  }

  return id;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
