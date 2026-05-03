import { deductStockEntriesByFifo } from "../../shared/rules/index.js";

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

export type ProductPrimaryCategory = "menswear" | "womenswear";
export type ProductSecondaryCategory = "top" | "outerwear" | "pants" | "skirt";
export type StockStatus = "normal" | "low_stock" | "out_of_stock" | "size_broken";

export interface CloudImageRefInput {
  fileId: string;
  cloudPath: string;
  usage: "product_main" | "product_extra" | "location";
  uploadedByUserId: string;
  uploadedAt: string;
  thumbnailFileId?: string;
  thumbnailCloudPath?: string;
  compressedFileId?: string;
  compressedCloudPath?: string;
}

export interface StoreMemberRecord {
  _id: string;
  storeId: string;
  userId: string;
  openId: string;
  status: "active";
}

export interface SupplierRecord {
  _id: string;
  storeId: string;
  name: string;
  status: "active" | "disabled";
}

export interface ProductCreateDocument {
  storeId: string;
  skuCode: string;
  primaryCategory: ProductPrimaryCategory;
  secondaryCategory: ProductSecondaryCategory;
  description?: string;
  mainImage: CloudImageRefInput;
  extraImages: CloudImageRefInput[];
  supplierId: string;
  purchasePrice: number;
  locationText?: string;
  locationImage?: CloudImageRefInput;
  deletionStatus: "active";
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductRecord extends Omit<ProductCreateDocument, "deletionStatus"> {
  _id: string;
  deletionStatus: "active" | "deleted";
  deletedAt?: string;
}

export interface InventoryItemCreateDocument {
  storeId: string;
  productId: string;
  color?: string;
  size: string;
  currentStock: number;
  totalInboundCount: number;
  totalSoldCount: 0;
  totalOwnerExchangeCount: 0;
  stockStatus: StockStatus;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItemRecord {
  _id: string;
  storeId: string;
  productId: string;
  color?: string;
  size: string;
  currentStock: number;
  totalInboundCount: number;
  totalSoldCount: number;
  totalOwnerExchangeCount: number;
  stockStatus: StockStatus;
  lastSoldAt?: string | undefined;
  createdAt: string;
  updatedAt: string;
}

export interface StockEntryCreateDocument {
  storeId: string;
  productId: string;
  inventoryItemId: string;
  source: "new_product_stock_in" | "restock" | "customer_return" | "stock_adjustment_increase";
  entryDate: string;
  quantity: number;
  estimatedRemainingQuantity: number;
  supplierId: string;
  purchasePrice: number;
  operatorUserId: string;
  createdAt: string;
  operationGroupId?: string;
}

export interface StockEntryRecord extends StockEntryCreateDocument {
  _id: string;
}

export interface StockMovementCreateDocument {
  storeId: string;
  productId: string;
  inventoryItemId: string;
  operationType:
    | "stock_in"
    | "sell_out"
    | "owner_exchange_out"
    | "customer_return"
    | "customer_exchange"
    | "stock_adjustment"
    | "undo";
  quantityChange: number;
  affectsSales: boolean;
  affectsInventoryAge: boolean;
  reason?: string;
  operatorUserId: string;
  operationTime: string;
  undoStatus: "normal" | "undone";
  operationGroupId: string;
  relatedMovementId?: string;
}

export interface StockMovementRecord extends Omit<StockMovementCreateDocument, "operationType"> {
  _id: string;
  operationType: string;
}

export interface OperationLogCreateDocument {
  storeId: string;
  targetType: "product";
  targetId: string;
  action: "create" | "update" | "stock_in" | "stock_out" | "adjust" | "undo";
  summary: string;
  operatorUserId: string;
  operationTime: string;
  relatedProductId: string;
  relatedMovementId?: string;
}

export interface OperationLogRecord extends Omit<OperationLogCreateDocument, "action"> {
  _id: string;
  action: string;
}

export interface ProductDependencies {
  database: CloudDatabase;
  getOpenId(): Promise<string> | string;
  now?: () => string;
  randomId?: () => string;
}

export interface StockInVariantInput {
  color?: string;
  size: string;
  quantity: number;
}

export interface CreateProductWithStockInInput {
  skuCode: string;
  primaryCategory: ProductPrimaryCategory;
  secondaryCategory: ProductSecondaryCategory;
  mainImage: CloudImageRefInput;
  supplierId: string;
  purchasePrice: number;
  stockItems: StockInVariantInput[];
  description?: string;
  extraImages?: CloudImageRefInput[];
  locationText?: string;
  locationImage?: CloudImageRefInput;
}

export interface RestockExistingProductInput {
  productId: string;
  supplierId?: string;
  purchasePrice?: number;
  stockItems: StockInVariantInput[];
}

export interface SellOutInventoryItemInput {
  productId: string;
  inventoryItemId: string;
  quantity: number;
}

export interface OwnerExchangeOutInventoryItemInput {
  productId: string;
  inventoryItemId: string;
  quantity: number;
}

export interface CustomerReturnInventoryItemInput {
  productId: string;
  inventoryItemId: string;
  quantity: number;
}

export interface CustomerExchangeInventoryItemInput {
  returnProductId: string;
  returnInventoryItemId: string;
  returnQuantity: number;
  exchangeOutProductId: string;
  exchangeOutInventoryItemId: string;
  exchangeOutQuantity: number;
}

export interface AdjustInventoryStockInput {
  productId: string;
  inventoryItemId: string;
  actualStock: number;
  reason: string;
}

export interface UndoLastInventoryOperationResult {
  undoneOperationGroupId: string;
  undoneMovementIds: string[];
  reverseMovementIds: string[];
  inventoryItems: InventoryItemResult[];
  operationLogId: string;
}

export interface ListProductsInput {
  skuCode?: string;
  description?: string;
  primaryCategory?: ProductPrimaryCategory;
  secondaryCategory?: ProductSecondaryCategory;
  color?: string;
  size?: string;
  supplierId?: string;
  stockStatus?: StockStatus;
  stagnantStatus?: string;
  sizeBrokenStatus?: boolean;
  includeDeleted?: boolean;
  limit?: number;
}

export interface GetProductDetailInput {
  productId: string;
  includeDeleted?: boolean;
}

export interface UpdateProductInfoAndLocationInput {
  productId: string;
  primaryCategory?: ProductPrimaryCategory;
  secondaryCategory?: ProductSecondaryCategory;
  description?: string;
  mainImage?: CloudImageRefInput;
  extraImages?: CloudImageRefInput[];
  supplierId?: string;
  purchasePrice?: number;
  locationText?: string;
  locationImage?: CloudImageRefInput;
}

export interface InventoryItemResult {
  id: string;
  storeId: string;
  productId: string;
  color?: string;
  size: string;
  currentStock: number;
  totalInboundCount: number;
  totalSoldCount: number;
  totalOwnerExchangeCount: number;
  stockStatus: StockStatus;
  lastSoldAt?: string | undefined;
  createdAt: string;
  updatedAt: string;
}

export interface ProductResult {
  id: string;
  storeId: string;
  skuCode: string;
  primaryCategory: ProductPrimaryCategory;
  secondaryCategory: ProductSecondaryCategory;
  description?: string;
  mainImage: CloudImageRefInput;
  extraImages: CloudImageRefInput[];
  supplierId: string;
  purchasePrice: number;
  locationText?: string;
  locationImage?: CloudImageRefInput;
  deletionStatus: "active" | "deleted";
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductWithStockInResult {
  product: ProductResult;
  inventoryItems: InventoryItemResult[];
  stockEntryIds: string[];
  stockMovementIds: string[];
  operationLogId: string;
}

export interface RestockExistingProductResult {
  productId: string;
  inventoryItems: InventoryItemResult[];
  stockEntryIds: string[];
  stockMovementIds: string[];
  operationLogId: string;
}

export interface SellOutInventoryItemResult {
  productId: string;
  inventoryItem: InventoryItemResult;
  stockMovementId: string;
  operationLogId: string;
  fifoDeductions: Array<{
    stockEntryId: string;
    quantityDeducted: number;
    estimatedRemainingQuantityAfterDeduction: number;
  }>;
}

export interface OwnerExchangeOutInventoryItemResult {
  productId: string;
  inventoryItem: InventoryItemResult;
  stockMovementId: string;
  operationLogId: string;
  fifoDeductions: Array<{
    stockEntryId: string;
    quantityDeducted: number;
    estimatedRemainingQuantityAfterDeduction: number;
  }>;
}

export interface CustomerReturnInventoryItemResult {
  productId: string;
  inventoryItem: InventoryItemResult;
  stockEntryId: string;
  stockMovementId: string;
  operationLogId: string;
}

export interface CustomerExchangeInventoryItemResult {
  returnProductId: string;
  exchangeOutProductId: string;
  returnedInventoryItem: InventoryItemResult;
  exchangedOutInventoryItem: InventoryItemResult;
  returnStockEntryId: string;
  returnStockMovementId: string;
  exchangeOutStockMovementId: string;
  operationLogId: string;
  fifoDeductions: Array<{
    stockEntryId: string;
    quantityDeducted: number;
    estimatedRemainingQuantityAfterDeduction: number;
  }>;
}

export interface AdjustInventoryStockResult {
  productId: string;
  inventoryItem: InventoryItemResult;
  adjustmentQuantity: number;
  stockEntryId?: string;
  stockMovementId: string;
  operationLogId: string;
  fifoDeductions: Array<{
    stockEntryId: string;
    quantityDeducted: number;
    estimatedRemainingQuantityAfterDeduction: number;
  }>;
}

export interface ProductListItemResult {
  id: string;
  storeId: string;
  skuCode: string;
  primaryCategory: ProductPrimaryCategory;
  secondaryCategory: ProductSecondaryCategory;
  description?: string;
  mainImage: CloudImageRefInput;
  supplierId: string;
  supplierName?: string;
  purchasePrice: number;
  totalStock: number;
  locationStatus: "set" | "missing";
  locationText?: string;
  stockStatuses: StockStatus[];
  deletionStatus: "active" | "deleted";
}

export interface ListProductsResult {
  products: ProductListItemResult[];
}

export interface SalesSummaryResult {
  totalSoldCount: number;
  recent14DaysSoldCount: number;
  recent30DaysSoldCount: number;
  lastSoldAt?: string;
}

export interface InventoryAgeSummaryResult {
  earliestEntryDate?: string;
  oldestInventoryAgeDays?: number;
  estimatedRemainingQuantity: number;
  stockEntries: Array<{
    id: string;
    inventoryItemId: string;
    entryDate: string;
    quantity: number;
    estimatedRemainingQuantity: number;
    supplierId: string;
    purchasePrice: number;
  }>;
}

export interface OperationLogSummaryResult {
  id: string;
  action: string;
  summary: string;
  operatorUserId: string;
  operationTime: string;
}

export interface ProductDetailResult {
  product: ProductResult;
  supplierName?: string;
  inventoryItems: InventoryItemResult[];
  totalStock: number;
  salesSummary: SalesSummaryResult;
  inventoryAgeSummary: InventoryAgeSummaryResult;
  operationLogs: OperationLogSummaryResult[];
}

export interface UpdateProductInfoAndLocationResult {
  product: ProductResult;
  operationLogId: string;
}

export class ProductError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProductError";
  }
}

const PRODUCT_DELETION_STATUS_ACTIVE = "active";
const STOCK_ENTRY_SOURCE_NEW_PRODUCT = "new_product_stock_in";
const STOCK_ENTRY_SOURCE_RESTOCK = "restock";
const STOCK_ENTRY_SOURCE_CUSTOMER_RETURN = "customer_return";
const STOCK_ENTRY_SOURCE_STOCK_ADJUSTMENT_INCREASE = "stock_adjustment_increase";
const STOCK_MOVEMENT_TYPE_STOCK_IN = "stock_in";
const STOCK_MOVEMENT_TYPE_SELL_OUT = "sell_out";
const STOCK_MOVEMENT_TYPE_OWNER_EXCHANGE_OUT = "owner_exchange_out";
const STOCK_MOVEMENT_TYPE_CUSTOMER_RETURN = "customer_return";
const STOCK_MOVEMENT_TYPE_CUSTOMER_EXCHANGE = "customer_exchange";
const STOCK_MOVEMENT_TYPE_STOCK_ADJUSTMENT = "stock_adjustment";
const STOCK_MOVEMENT_TYPE_UNDO = "undo";
const STOCK_MOVEMENT_UNDO_STATUS_NORMAL = "normal";
const STOCK_MOVEMENT_UNDO_STATUS_UNDONE = "undone";

export async function createProductWithStockIn(
  input: CreateProductWithStockInInput,
  dependencies: ProductDependencies
): Promise<CreateProductWithStockInResult> {
  const normalizedInput = normalizeCreateProductWithStockInInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);
  const operationGroupId = getOperationGroupId(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    await assertSkuCodeAvailable(transaction, context.member.storeId, normalizedInput.skuCode);
    await assertSupplierAvailable(transaction, context.member.storeId, normalizedInput.supplierId);

    const productAddResult = await transaction.collection<ProductCreateDocument>("products").add({
      storeId: context.member.storeId,
      skuCode: normalizedInput.skuCode,
      primaryCategory: normalizedInput.primaryCategory,
      secondaryCategory: normalizedInput.secondaryCategory,
      ...(normalizedInput.description === undefined
        ? {}
        : { description: normalizedInput.description }),
      mainImage: normalizedInput.mainImage,
      extraImages: normalizedInput.extraImages ?? [],
      supplierId: normalizedInput.supplierId,
      purchasePrice: normalizedInput.purchasePrice,
      ...(normalizedInput.locationText === undefined
        ? {}
        : { locationText: normalizedInput.locationText }),
      ...(normalizedInput.locationImage === undefined
        ? {}
        : { locationImage: normalizedInput.locationImage }),
      deletionStatus: PRODUCT_DELETION_STATUS_ACTIVE,
      createdByUserId: context.member.userId,
      createdAt: timestamp,
      updatedAt: timestamp
    });
    const productId = readAddId(productAddResult, "product");
    const inventoryItems: InventoryItemResult[] = [];
    const stockEntryIds: string[] = [];
    const stockMovementIds: string[] = [];

    for (const stockItem of normalizedInput.stockItems) {
      const inventoryAddResult = await transaction
        .collection<InventoryItemCreateDocument>("inventoryItems")
        .add({
          storeId: context.member.storeId,
          productId,
          ...(stockItem.color === undefined ? {} : { color: stockItem.color }),
          size: stockItem.size,
          currentStock: stockItem.quantity,
          totalInboundCount: stockItem.quantity,
          totalSoldCount: 0,
          totalOwnerExchangeCount: 0,
          stockStatus: getInitialStockStatus(stockItem.quantity),
          createdAt: timestamp,
          updatedAt: timestamp
        });
      const inventoryItemId = readAddId(inventoryAddResult, "inventory item");

      const stockEntryAddResult = await transaction
        .collection<StockEntryCreateDocument>("stockEntries")
        .add({
          storeId: context.member.storeId,
          productId,
          inventoryItemId,
          source: STOCK_ENTRY_SOURCE_NEW_PRODUCT,
          entryDate: timestamp,
          quantity: stockItem.quantity,
          estimatedRemainingQuantity: stockItem.quantity,
          supplierId: normalizedInput.supplierId,
          purchasePrice: normalizedInput.purchasePrice,
          operatorUserId: context.member.userId,
          createdAt: timestamp
        });
      const stockEntryId = readAddId(stockEntryAddResult, "stock entry");

      const stockMovementAddResult = await transaction
        .collection<StockMovementCreateDocument>("stockMovements")
        .add({
          storeId: context.member.storeId,
          productId,
          inventoryItemId,
          operationType: STOCK_MOVEMENT_TYPE_STOCK_IN,
          quantityChange: stockItem.quantity,
          affectsSales: false,
          affectsInventoryAge: true,
          operatorUserId: context.member.userId,
          operationTime: timestamp,
          undoStatus: STOCK_MOVEMENT_UNDO_STATUS_NORMAL,
          operationGroupId
        });
      const stockMovementId = readAddId(stockMovementAddResult, "stock movement");

      inventoryItems.push({
        id: inventoryItemId,
        storeId: context.member.storeId,
        productId,
        ...(stockItem.color === undefined ? {} : { color: stockItem.color }),
        size: stockItem.size,
        currentStock: stockItem.quantity,
        totalInboundCount: stockItem.quantity,
        totalSoldCount: 0,
        totalOwnerExchangeCount: 0,
        stockStatus: getInitialStockStatus(stockItem.quantity),
        createdAt: timestamp,
        updatedAt: timestamp
      });
      stockEntryIds.push(stockEntryId);
      stockMovementIds.push(stockMovementId);
    }

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId: context.member.storeId,
        targetType: "product",
        targetId: productId,
        action: "create",
        summary: "create_product_with_stock_in",
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        relatedProductId: productId
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    return {
      product: {
        id: productId,
        storeId: context.member.storeId,
        skuCode: normalizedInput.skuCode,
        primaryCategory: normalizedInput.primaryCategory,
        secondaryCategory: normalizedInput.secondaryCategory,
        ...(normalizedInput.description === undefined
          ? {}
          : { description: normalizedInput.description }),
        mainImage: normalizedInput.mainImage,
        extraImages: normalizedInput.extraImages ?? [],
        supplierId: normalizedInput.supplierId,
        purchasePrice: normalizedInput.purchasePrice,
        ...(normalizedInput.locationText === undefined
          ? {}
          : { locationText: normalizedInput.locationText }),
        ...(normalizedInput.locationImage === undefined
          ? {}
          : { locationImage: normalizedInput.locationImage }),
        deletionStatus: PRODUCT_DELETION_STATUS_ACTIVE,
        createdByUserId: context.member.userId,
        createdAt: timestamp,
        updatedAt: timestamp
      },
      inventoryItems,
      stockEntryIds,
      stockMovementIds,
      operationLogId
    };
  });
}

export async function restockExistingProduct(
  input: RestockExistingProductInput,
  dependencies: ProductDependencies
): Promise<RestockExistingProductResult> {
  const normalizedInput = normalizeRestockExistingProductInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);
  const operationGroupId = getOperationGroupId(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    const product = await findActiveProductById(
      transaction,
      context.member.storeId,
      normalizedInput.productId
    );

    if (!product) {
      throw new ProductError("Product does not exist in current store.");
    }

    const supplierId = normalizedInput.supplierId ?? product.supplierId;
    const purchasePrice = normalizedInput.purchasePrice ?? product.purchasePrice;

    await assertSupplierAvailable(transaction, context.member.storeId, supplierId);

    const inventoryItems: InventoryItemResult[] = [];
    const stockEntryIds: string[] = [];
    const stockMovementIds: string[] = [];

    for (const stockItem of normalizedInput.stockItems) {
      const existingInventoryItem = await findInventoryItemByVariant(
        transaction,
        context.member.storeId,
        product._id,
        stockItem
      );
      let inventoryItemId: string;
      let inventoryItemResult: InventoryItemResult;

      if (existingInventoryItem) {
        const currentStock = existingInventoryItem.currentStock + stockItem.quantity;
        const totalInboundCount = existingInventoryItem.totalInboundCount + stockItem.quantity;
        const stockStatus = getInitialStockStatus(currentStock);

        await transaction
          .collection<InventoryItemRecord>("inventoryItems")
          .doc(existingInventoryItem._id)
          .update({
            data: {
              currentStock,
              totalInboundCount,
              stockStatus,
              updatedAt: timestamp
            }
          });

        inventoryItemId = existingInventoryItem._id;
        inventoryItemResult = {
          id: inventoryItemId,
          storeId: existingInventoryItem.storeId,
          productId: existingInventoryItem.productId,
          ...(existingInventoryItem.color === undefined
            ? {}
            : { color: existingInventoryItem.color }),
          size: existingInventoryItem.size,
          currentStock,
          totalInboundCount,
          totalSoldCount: existingInventoryItem.totalSoldCount,
          totalOwnerExchangeCount: existingInventoryItem.totalOwnerExchangeCount,
          stockStatus,
          createdAt: existingInventoryItem.createdAt,
          updatedAt: timestamp
        };
      } else {
        const inventoryAddResult = await transaction
          .collection<InventoryItemCreateDocument>("inventoryItems")
          .add({
            storeId: context.member.storeId,
            productId: product._id,
            ...(stockItem.color === undefined ? {} : { color: stockItem.color }),
            size: stockItem.size,
            currentStock: stockItem.quantity,
            totalInboundCount: stockItem.quantity,
            totalSoldCount: 0,
            totalOwnerExchangeCount: 0,
            stockStatus: getInitialStockStatus(stockItem.quantity),
            createdAt: timestamp,
            updatedAt: timestamp
          });

        inventoryItemId = readAddId(inventoryAddResult, "inventory item");
        inventoryItemResult = {
          id: inventoryItemId,
          storeId: context.member.storeId,
          productId: product._id,
          ...(stockItem.color === undefined ? {} : { color: stockItem.color }),
          size: stockItem.size,
          currentStock: stockItem.quantity,
          totalInboundCount: stockItem.quantity,
          totalSoldCount: 0,
          totalOwnerExchangeCount: 0,
          stockStatus: getInitialStockStatus(stockItem.quantity),
          createdAt: timestamp,
          updatedAt: timestamp
        };
      }

      const stockEntryAddResult = await transaction
        .collection<StockEntryCreateDocument>("stockEntries")
        .add({
          storeId: context.member.storeId,
          productId: product._id,
          inventoryItemId,
          source: STOCK_ENTRY_SOURCE_RESTOCK,
          entryDate: timestamp,
          quantity: stockItem.quantity,
          estimatedRemainingQuantity: stockItem.quantity,
          supplierId,
          purchasePrice,
          operatorUserId: context.member.userId,
          createdAt: timestamp
        });
      const stockEntryId = readAddId(stockEntryAddResult, "stock entry");

      const stockMovementAddResult = await transaction
        .collection<StockMovementCreateDocument>("stockMovements")
        .add({
          storeId: context.member.storeId,
          productId: product._id,
          inventoryItemId,
          operationType: STOCK_MOVEMENT_TYPE_STOCK_IN,
          quantityChange: stockItem.quantity,
          affectsSales: false,
          affectsInventoryAge: true,
          operatorUserId: context.member.userId,
          operationTime: timestamp,
          undoStatus: STOCK_MOVEMENT_UNDO_STATUS_NORMAL,
          operationGroupId
        });
      const stockMovementId = readAddId(stockMovementAddResult, "stock movement");

      inventoryItems.push(inventoryItemResult);
      stockEntryIds.push(stockEntryId);
      stockMovementIds.push(stockMovementId);
    }

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId: context.member.storeId,
        targetType: "product",
        targetId: product._id,
        action: "create",
        summary: "restock_existing_product",
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        relatedProductId: product._id
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    return {
      productId: product._id,
      inventoryItems,
      stockEntryIds,
      stockMovementIds,
      operationLogId
    };
  });
}

export async function sellOutInventoryItem(
  input: SellOutInventoryItemInput,
  dependencies: ProductDependencies
): Promise<SellOutInventoryItemResult> {
  const normalizedInput = normalizeSellOutInventoryItemInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);
  const operationGroupId = getOperationGroupId(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    const product = await findActiveProductById(
      transaction,
      context.member.storeId,
      normalizedInput.productId
    );

    if (!product) {
      throw new ProductError("Product does not exist in current store.");
    }

    const inventoryItem = await findInventoryItemById(
      transaction,
      context.member.storeId,
      product._id,
      normalizedInput.inventoryItemId
    );

    if (!inventoryItem) {
      throw new ProductError("Inventory item does not exist in current store.");
    }

    if (normalizedInput.quantity > inventoryItem.currentStock) {
      throw new ProductError("Stock out quantity cannot exceed current stock.");
    }

    const stockEntries = (
      await queryCollectionByProduct<StockEntryRecord>(
        transaction,
        "stockEntries",
        context.member.storeId,
        product._id
      )
    ).filter((entry) => entry.inventoryItemId === inventoryItem._id);
    const fifoResult = deductStockEntriesByFifo(
      stockEntries.map((entry) => ({
        id: entry._id,
        entryDate: entry.entryDate,
        quantity: entry.quantity,
        estimatedRemainingQuantity: entry.estimatedRemainingQuantity
      })),
      normalizedInput.quantity
    );

    if (!fifoResult.ok) {
      throw new ProductError("Stock out quantity cannot exceed available FIFO stock entries.");
    }

    const stockEntryById = new Map(stockEntries.map((entry) => [entry._id, entry]));

    for (const deduction of fifoResult.deductions) {
      const fifoEntry = fifoResult.stockEntries.find(
        (entry) => entry.id === deduction.stockEntryId
      );

      if (!fifoEntry || !stockEntryById.has(deduction.stockEntryId)) {
        throw new ProductError("FIFO stock entry deduction is inconsistent.");
      }

      await transaction
        .collection<StockEntryRecord>("stockEntries")
        .doc(deduction.stockEntryId)
        .update({
          data: {
            estimatedRemainingQuantity: fifoEntry.estimatedRemainingQuantityAfterDeduction
          }
        });
    }

    const currentStock = inventoryItem.currentStock - normalizedInput.quantity;
    const totalSoldCount = inventoryItem.totalSoldCount + normalizedInput.quantity;
    const stockStatus = getStockStatusAfterStockOut(currentStock);

    await transaction
      .collection<InventoryItemRecord>("inventoryItems")
      .doc(inventoryItem._id)
      .update({
        data: {
          currentStock,
          totalSoldCount,
          lastSoldAt: timestamp,
          stockStatus,
          updatedAt: timestamp
        }
      });

    const stockMovementAddResult = await transaction
      .collection<StockMovementCreateDocument>("stockMovements")
      .add({
        storeId: context.member.storeId,
        productId: product._id,
        inventoryItemId: inventoryItem._id,
        operationType: STOCK_MOVEMENT_TYPE_SELL_OUT,
        quantityChange: -normalizedInput.quantity,
        affectsSales: true,
        affectsInventoryAge: true,
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        undoStatus: STOCK_MOVEMENT_UNDO_STATUS_NORMAL,
        operationGroupId
      });
    const stockMovementId = readAddId(stockMovementAddResult, "stock movement");

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId: context.member.storeId,
        targetType: "product",
        targetId: product._id,
        action: "stock_out",
        summary: "sell_out_inventory_item",
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        relatedProductId: product._id,
        relatedMovementId: stockMovementId
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    return {
      productId: product._id,
      inventoryItem: {
        id: inventoryItem._id,
        storeId: inventoryItem.storeId,
        productId: inventoryItem.productId,
        ...(inventoryItem.color === undefined ? {} : { color: inventoryItem.color }),
        size: inventoryItem.size,
        currentStock,
        totalInboundCount: inventoryItem.totalInboundCount,
        totalSoldCount,
        totalOwnerExchangeCount: inventoryItem.totalOwnerExchangeCount,
        stockStatus,
        lastSoldAt: timestamp,
        createdAt: inventoryItem.createdAt,
        updatedAt: timestamp
      },
      stockMovementId,
      operationLogId,
      fifoDeductions: fifoResult.deductions.map((deduction) => {
        const fifoEntry = fifoResult.stockEntries.find(
          (entry) => entry.id === deduction.stockEntryId
        );

        return {
          stockEntryId: deduction.stockEntryId,
          quantityDeducted: deduction.quantityDeducted,
          estimatedRemainingQuantityAfterDeduction:
            fifoEntry?.estimatedRemainingQuantityAfterDeduction ?? 0
        };
      })
    };
  });
}

export async function ownerExchangeOutInventoryItem(
  input: OwnerExchangeOutInventoryItemInput,
  dependencies: ProductDependencies
): Promise<OwnerExchangeOutInventoryItemResult> {
  const normalizedInput = normalizeOwnerExchangeOutInventoryItemInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);
  const operationGroupId = getOperationGroupId(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    const product = await findActiveProductById(
      transaction,
      context.member.storeId,
      normalizedInput.productId
    );

    if (!product) {
      throw new ProductError("Product does not exist in current store.");
    }

    const inventoryItem = await findInventoryItemById(
      transaction,
      context.member.storeId,
      product._id,
      normalizedInput.inventoryItemId
    );

    if (!inventoryItem) {
      throw new ProductError("Inventory item does not exist in current store.");
    }

    if (normalizedInput.quantity > inventoryItem.currentStock) {
      throw new ProductError("Stock out quantity cannot exceed current stock.");
    }

    const stockEntries = (
      await queryCollectionByProduct<StockEntryRecord>(
        transaction,
        "stockEntries",
        context.member.storeId,
        product._id
      )
    ).filter((entry) => entry.inventoryItemId === inventoryItem._id);
    const fifoResult = deductStockEntriesByFifo(
      stockEntries.map((entry) => ({
        id: entry._id,
        entryDate: entry.entryDate,
        quantity: entry.quantity,
        estimatedRemainingQuantity: entry.estimatedRemainingQuantity
      })),
      normalizedInput.quantity
    );

    if (!fifoResult.ok) {
      throw new ProductError("Stock out quantity cannot exceed available FIFO stock entries.");
    }

    const stockEntryById = new Map(stockEntries.map((entry) => [entry._id, entry]));

    for (const deduction of fifoResult.deductions) {
      const fifoEntry = fifoResult.stockEntries.find(
        (entry) => entry.id === deduction.stockEntryId
      );

      if (!fifoEntry || !stockEntryById.has(deduction.stockEntryId)) {
        throw new ProductError("FIFO stock entry deduction is inconsistent.");
      }

      await transaction
        .collection<StockEntryRecord>("stockEntries")
        .doc(deduction.stockEntryId)
        .update({
          data: {
            estimatedRemainingQuantity: fifoEntry.estimatedRemainingQuantityAfterDeduction
          }
        });
    }

    const currentStock = inventoryItem.currentStock - normalizedInput.quantity;
    const totalOwnerExchangeCount =
      inventoryItem.totalOwnerExchangeCount + normalizedInput.quantity;
    const stockStatus = getStockStatusAfterStockOut(currentStock);

    await transaction
      .collection<InventoryItemRecord>("inventoryItems")
      .doc(inventoryItem._id)
      .update({
        data: {
          currentStock,
          totalOwnerExchangeCount,
          stockStatus,
          updatedAt: timestamp
        }
      });

    const stockMovementAddResult = await transaction
      .collection<StockMovementCreateDocument>("stockMovements")
      .add({
        storeId: context.member.storeId,
        productId: product._id,
        inventoryItemId: inventoryItem._id,
        operationType: STOCK_MOVEMENT_TYPE_OWNER_EXCHANGE_OUT,
        quantityChange: -normalizedInput.quantity,
        affectsSales: false,
        affectsInventoryAge: true,
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        undoStatus: STOCK_MOVEMENT_UNDO_STATUS_NORMAL,
        operationGroupId
      });
    const stockMovementId = readAddId(stockMovementAddResult, "stock movement");

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId: context.member.storeId,
        targetType: "product",
        targetId: product._id,
        action: "stock_out",
        summary: "owner_exchange_out_inventory_item",
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        relatedProductId: product._id,
        relatedMovementId: stockMovementId
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    return {
      productId: product._id,
      inventoryItem: {
        id: inventoryItem._id,
        storeId: inventoryItem.storeId,
        productId: inventoryItem.productId,
        ...(inventoryItem.color === undefined ? {} : { color: inventoryItem.color }),
        size: inventoryItem.size,
        currentStock,
        totalInboundCount: inventoryItem.totalInboundCount,
        totalSoldCount: inventoryItem.totalSoldCount,
        totalOwnerExchangeCount,
        stockStatus,
        ...(inventoryItem.lastSoldAt === undefined ? {} : { lastSoldAt: inventoryItem.lastSoldAt }),
        createdAt: inventoryItem.createdAt,
        updatedAt: timestamp
      },
      stockMovementId,
      operationLogId,
      fifoDeductions: fifoResult.deductions.map((deduction) => {
        const fifoEntry = fifoResult.stockEntries.find(
          (entry) => entry.id === deduction.stockEntryId
        );

        return {
          stockEntryId: deduction.stockEntryId,
          quantityDeducted: deduction.quantityDeducted,
          estimatedRemainingQuantityAfterDeduction:
            fifoEntry?.estimatedRemainingQuantityAfterDeduction ?? 0
        };
      })
    };
  });
}

export async function customerReturnInventoryItem(
  input: CustomerReturnInventoryItemInput,
  dependencies: ProductDependencies
): Promise<CustomerReturnInventoryItemResult> {
  const normalizedInput = normalizeCustomerReturnInventoryItemInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);
  const operationGroupId = getOperationGroupId(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    const product = await findActiveProductById(
      transaction,
      context.member.storeId,
      normalizedInput.productId
    );

    if (!product) {
      throw new ProductError("Product does not exist in current store.");
    }

    const inventoryItem = await findInventoryItemById(
      transaction,
      context.member.storeId,
      product._id,
      normalizedInput.inventoryItemId
    );

    if (!inventoryItem) {
      throw new ProductError("Inventory item does not exist in current store.");
    }

    const currentStock = inventoryItem.currentStock + normalizedInput.quantity;
    const totalInboundCount = inventoryItem.totalInboundCount + normalizedInput.quantity;
    const stockStatus = getInitialStockStatus(currentStock);

    await transaction
      .collection<InventoryItemRecord>("inventoryItems")
      .doc(inventoryItem._id)
      .update({
        data: {
          currentStock,
          totalInboundCount,
          stockStatus,
          updatedAt: timestamp
        }
      });

    const stockEntryAddResult = await transaction
      .collection<StockEntryCreateDocument>("stockEntries")
      .add({
        storeId: context.member.storeId,
        productId: product._id,
        inventoryItemId: inventoryItem._id,
        source: STOCK_ENTRY_SOURCE_CUSTOMER_RETURN,
        entryDate: timestamp,
        quantity: normalizedInput.quantity,
        estimatedRemainingQuantity: normalizedInput.quantity,
        supplierId: product.supplierId,
        purchasePrice: product.purchasePrice,
        operatorUserId: context.member.userId,
        createdAt: timestamp,
        operationGroupId
      });
    const stockEntryId = readAddId(stockEntryAddResult, "stock entry");

    const stockMovementAddResult = await transaction
      .collection<StockMovementCreateDocument>("stockMovements")
      .add({
        storeId: context.member.storeId,
        productId: product._id,
        inventoryItemId: inventoryItem._id,
        operationType: STOCK_MOVEMENT_TYPE_CUSTOMER_RETURN,
        quantityChange: normalizedInput.quantity,
        affectsSales: false,
        affectsInventoryAge: true,
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        undoStatus: STOCK_MOVEMENT_UNDO_STATUS_NORMAL,
        operationGroupId
      });
    const stockMovementId = readAddId(stockMovementAddResult, "stock movement");

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId: context.member.storeId,
        targetType: "product",
        targetId: product._id,
        action: "stock_in",
        summary: "customer_return_inventory_item",
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        relatedProductId: product._id,
        relatedMovementId: stockMovementId
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    return {
      productId: product._id,
      inventoryItem: {
        id: inventoryItem._id,
        storeId: inventoryItem.storeId,
        productId: inventoryItem.productId,
        ...(inventoryItem.color === undefined ? {} : { color: inventoryItem.color }),
        size: inventoryItem.size,
        currentStock,
        totalInboundCount,
        totalSoldCount: inventoryItem.totalSoldCount,
        totalOwnerExchangeCount: inventoryItem.totalOwnerExchangeCount,
        stockStatus,
        ...(inventoryItem.lastSoldAt === undefined ? {} : { lastSoldAt: inventoryItem.lastSoldAt }),
        createdAt: inventoryItem.createdAt,
        updatedAt: timestamp
      },
      stockEntryId,
      stockMovementId,
      operationLogId
    };
  });
}

export async function customerExchangeInventoryItem(
  input: CustomerExchangeInventoryItemInput,
  dependencies: ProductDependencies
): Promise<CustomerExchangeInventoryItemResult> {
  const normalizedInput = normalizeCustomerExchangeInventoryItemInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);
  const operationGroupId = getOperationGroupId(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    const returnProduct = await findActiveProductById(
      transaction,
      context.member.storeId,
      normalizedInput.returnProductId
    );

    if (!returnProduct) {
      throw new ProductError("Returned product does not exist in current store.");
    }

    const exchangeOutProduct = await findActiveProductById(
      transaction,
      context.member.storeId,
      normalizedInput.exchangeOutProductId
    );

    if (!exchangeOutProduct) {
      throw new ProductError("Exchange out product does not exist in current store.");
    }

    const returnedInventoryItem = await findInventoryItemById(
      transaction,
      context.member.storeId,
      returnProduct._id,
      normalizedInput.returnInventoryItemId
    );

    if (!returnedInventoryItem) {
      throw new ProductError("Returned inventory item does not exist in current store.");
    }

    const exchangeOutInventoryItem = await findInventoryItemById(
      transaction,
      context.member.storeId,
      exchangeOutProduct._id,
      normalizedInput.exchangeOutInventoryItemId
    );

    if (!exchangeOutInventoryItem) {
      throw new ProductError("Exchange out inventory item does not exist in current store.");
    }

    if (normalizedInput.exchangeOutQuantity > exchangeOutInventoryItem.currentStock) {
      throw new ProductError("Exchange out quantity cannot exceed current stock.");
    }

    const exchangeOutStockEntries = (
      await queryCollectionByProduct<StockEntryRecord>(
        transaction,
        "stockEntries",
        context.member.storeId,
        exchangeOutProduct._id
      )
    ).filter((entry) => entry.inventoryItemId === exchangeOutInventoryItem._id);
    const fifoResult = deductStockEntriesByFifo(
      exchangeOutStockEntries.map((entry) => ({
        id: entry._id,
        entryDate: entry.entryDate,
        quantity: entry.quantity,
        estimatedRemainingQuantity: entry.estimatedRemainingQuantity
      })),
      normalizedInput.exchangeOutQuantity
    );

    if (!fifoResult.ok) {
      throw new ProductError("Exchange out quantity cannot exceed available FIFO stock entries.");
    }

    const exchangeOutStockEntryById = new Map(
      exchangeOutStockEntries.map((entry) => [entry._id, entry])
    );

    for (const deduction of fifoResult.deductions) {
      const fifoEntry = fifoResult.stockEntries.find(
        (entry) => entry.id === deduction.stockEntryId
      );

      if (!fifoEntry || !exchangeOutStockEntryById.has(deduction.stockEntryId)) {
        throw new ProductError("FIFO stock entry deduction is inconsistent.");
      }

      await transaction
        .collection<StockEntryRecord>("stockEntries")
        .doc(deduction.stockEntryId)
        .update({
          data: {
            estimatedRemainingQuantity: fifoEntry.estimatedRemainingQuantityAfterDeduction
          }
        });
    }

    const isSameInventoryItem = returnedInventoryItem._id === exchangeOutInventoryItem._id;
    const returnedCurrentStock =
      returnedInventoryItem.currentStock + normalizedInput.returnQuantity;
    const returnedTotalInboundCount =
      returnedInventoryItem.totalInboundCount + normalizedInput.returnQuantity;
    const exchangedOutCurrentStock =
      exchangeOutInventoryItem.currentStock - normalizedInput.exchangeOutQuantity;

    if (isSameInventoryItem) {
      const currentStock =
        returnedInventoryItem.currentStock +
        normalizedInput.returnQuantity -
        normalizedInput.exchangeOutQuantity;

      await transaction
        .collection<InventoryItemRecord>("inventoryItems")
        .doc(returnedInventoryItem._id)
        .update({
          data: {
            currentStock,
            totalInboundCount: returnedTotalInboundCount,
            stockStatus: getStockStatusAfterStockOut(currentStock),
            updatedAt: timestamp
          }
        });
    } else {
      await transaction
        .collection<InventoryItemRecord>("inventoryItems")
        .doc(returnedInventoryItem._id)
        .update({
          data: {
            currentStock: returnedCurrentStock,
            totalInboundCount: returnedTotalInboundCount,
            stockStatus: getInitialStockStatus(returnedCurrentStock),
            updatedAt: timestamp
          }
        });

      await transaction
        .collection<InventoryItemRecord>("inventoryItems")
        .doc(exchangeOutInventoryItem._id)
        .update({
          data: {
            currentStock: exchangedOutCurrentStock,
            stockStatus: getStockStatusAfterStockOut(exchangedOutCurrentStock),
            updatedAt: timestamp
          }
        });
    }

    const returnStockEntryAddResult = await transaction
      .collection<StockEntryCreateDocument>("stockEntries")
      .add({
        storeId: context.member.storeId,
        productId: returnProduct._id,
        inventoryItemId: returnedInventoryItem._id,
        source: STOCK_ENTRY_SOURCE_CUSTOMER_RETURN,
        entryDate: timestamp,
        quantity: normalizedInput.returnQuantity,
        estimatedRemainingQuantity: normalizedInput.returnQuantity,
        supplierId: returnProduct.supplierId,
        purchasePrice: returnProduct.purchasePrice,
        operatorUserId: context.member.userId,
        createdAt: timestamp,
        operationGroupId
      });
    const returnStockEntryId = readAddId(returnStockEntryAddResult, "stock entry");

    const returnStockMovementAddResult = await transaction
      .collection<StockMovementCreateDocument>("stockMovements")
      .add({
        storeId: context.member.storeId,
        productId: returnProduct._id,
        inventoryItemId: returnedInventoryItem._id,
        operationType: STOCK_MOVEMENT_TYPE_CUSTOMER_EXCHANGE,
        quantityChange: normalizedInput.returnQuantity,
        affectsSales: false,
        affectsInventoryAge: true,
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        undoStatus: STOCK_MOVEMENT_UNDO_STATUS_NORMAL,
        operationGroupId
      });
    const returnStockMovementId = readAddId(returnStockMovementAddResult, "stock movement");

    const exchangeOutStockMovementAddResult = await transaction
      .collection<StockMovementCreateDocument>("stockMovements")
      .add({
        storeId: context.member.storeId,
        productId: exchangeOutProduct._id,
        inventoryItemId: exchangeOutInventoryItem._id,
        operationType: STOCK_MOVEMENT_TYPE_CUSTOMER_EXCHANGE,
        quantityChange: -normalizedInput.exchangeOutQuantity,
        affectsSales: false,
        affectsInventoryAge: true,
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        undoStatus: STOCK_MOVEMENT_UNDO_STATUS_NORMAL,
        operationGroupId
      });
    const exchangeOutStockMovementId = readAddId(
      exchangeOutStockMovementAddResult,
      "stock movement"
    );

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId: context.member.storeId,
        targetType: "product",
        targetId: exchangeOutProduct._id,
        action: "stock_out",
        summary: "customer_exchange_inventory_item",
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        relatedProductId: exchangeOutProduct._id,
        relatedMovementId: exchangeOutStockMovementId
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    const sameItemCurrentStock =
      returnedInventoryItem.currentStock +
      normalizedInput.returnQuantity -
      normalizedInput.exchangeOutQuantity;
    const returnedInventoryResult: InventoryItemResult = isSameInventoryItem
      ? toInventoryItemResult({
          ...returnedInventoryItem,
          currentStock: sameItemCurrentStock,
          totalInboundCount: returnedTotalInboundCount,
          stockStatus: getStockStatusAfterStockOut(sameItemCurrentStock),
          updatedAt: timestamp
        })
      : toInventoryItemResult({
          ...returnedInventoryItem,
          currentStock: returnedCurrentStock,
          totalInboundCount: returnedTotalInboundCount,
          stockStatus: getInitialStockStatus(returnedCurrentStock),
          updatedAt: timestamp
        });
    const exchangeOutInventoryResult: InventoryItemResult = isSameInventoryItem
      ? returnedInventoryResult
      : toInventoryItemResult({
          ...exchangeOutInventoryItem,
          currentStock: exchangedOutCurrentStock,
          stockStatus: getStockStatusAfterStockOut(exchangedOutCurrentStock),
          updatedAt: timestamp
        });

    return {
      returnProductId: returnProduct._id,
      exchangeOutProductId: exchangeOutProduct._id,
      returnedInventoryItem: returnedInventoryResult,
      exchangedOutInventoryItem: exchangeOutInventoryResult,
      returnStockEntryId,
      returnStockMovementId,
      exchangeOutStockMovementId,
      operationLogId,
      fifoDeductions: fifoResult.deductions.map((deduction) => {
        const fifoEntry = fifoResult.stockEntries.find(
          (entry) => entry.id === deduction.stockEntryId
        );

        return {
          stockEntryId: deduction.stockEntryId,
          quantityDeducted: deduction.quantityDeducted,
          estimatedRemainingQuantityAfterDeduction:
            fifoEntry?.estimatedRemainingQuantityAfterDeduction ?? 0
        };
      })
    };
  });
}

export async function adjustInventoryStock(
  input: AdjustInventoryStockInput,
  dependencies: ProductDependencies
): Promise<AdjustInventoryStockResult> {
  const normalizedInput = normalizeAdjustInventoryStockInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);
  const operationGroupId = getOperationGroupId(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    const product = await findActiveProductById(
      transaction,
      context.member.storeId,
      normalizedInput.productId
    );

    if (!product) {
      throw new ProductError("Product does not exist in current store.");
    }

    const inventoryItem = await findInventoryItemById(
      transaction,
      context.member.storeId,
      product._id,
      normalizedInput.inventoryItemId
    );

    if (!inventoryItem) {
      throw new ProductError("Inventory item does not exist in current store.");
    }

    const adjustmentQuantity = normalizedInput.actualStock - inventoryItem.currentStock;

    if (adjustmentQuantity === 0) {
      throw new ProductError("Actual stock must differ from current stock.");
    }

    const fifoDeductions: AdjustInventoryStockResult["fifoDeductions"] = [];
    let stockEntryId: string | undefined;

    if (adjustmentQuantity < 0) {
      const decreaseQuantity = Math.abs(adjustmentQuantity);
      const stockEntries = (
        await queryCollectionByProduct<StockEntryRecord>(
          transaction,
          "stockEntries",
          context.member.storeId,
          product._id
        )
      ).filter((entry) => entry.inventoryItemId === inventoryItem._id);
      const fifoResult = deductStockEntriesByFifo(
        stockEntries.map((entry) => ({
          id: entry._id,
          entryDate: entry.entryDate,
          quantity: entry.quantity,
          estimatedRemainingQuantity: entry.estimatedRemainingQuantity
        })),
        decreaseQuantity
      );

      if (!fifoResult.ok) {
        throw new ProductError(
          "Stock adjustment decrease cannot exceed available FIFO stock entries."
        );
      }

      const stockEntryById = new Map(stockEntries.map((entry) => [entry._id, entry]));

      for (const deduction of fifoResult.deductions) {
        const fifoEntry = fifoResult.stockEntries.find(
          (entry) => entry.id === deduction.stockEntryId
        );

        if (!fifoEntry || !stockEntryById.has(deduction.stockEntryId)) {
          throw new ProductError("FIFO stock entry deduction is inconsistent.");
        }

        await transaction
          .collection<StockEntryRecord>("stockEntries")
          .doc(deduction.stockEntryId)
          .update({
            data: {
              estimatedRemainingQuantity: fifoEntry.estimatedRemainingQuantityAfterDeduction
            }
          });

        fifoDeductions.push({
          stockEntryId: deduction.stockEntryId,
          quantityDeducted: deduction.quantityDeducted,
          estimatedRemainingQuantityAfterDeduction:
            fifoEntry.estimatedRemainingQuantityAfterDeduction
        });
      }
    } else {
      const stockEntryAddResult = await transaction
        .collection<StockEntryCreateDocument>("stockEntries")
        .add({
          storeId: context.member.storeId,
          productId: product._id,
          inventoryItemId: inventoryItem._id,
          source: STOCK_ENTRY_SOURCE_STOCK_ADJUSTMENT_INCREASE,
          entryDate: timestamp,
          quantity: adjustmentQuantity,
          estimatedRemainingQuantity: adjustmentQuantity,
          supplierId: product.supplierId,
          purchasePrice: product.purchasePrice,
          operatorUserId: context.member.userId,
          createdAt: timestamp,
          operationGroupId
        });
      stockEntryId = readAddId(stockEntryAddResult, "stock entry");
    }

    const totalInboundCount =
      adjustmentQuantity > 0
        ? inventoryItem.totalInboundCount + adjustmentQuantity
        : inventoryItem.totalInboundCount;
    const stockStatus = getStockStatusAfterStockOut(normalizedInput.actualStock);

    await transaction
      .collection<InventoryItemRecord>("inventoryItems")
      .doc(inventoryItem._id)
      .update({
        data: {
          currentStock: normalizedInput.actualStock,
          totalInboundCount,
          stockStatus,
          updatedAt: timestamp
        }
      });

    const stockMovementAddResult = await transaction
      .collection<StockMovementCreateDocument>("stockMovements")
      .add({
        storeId: context.member.storeId,
        productId: product._id,
        inventoryItemId: inventoryItem._id,
        operationType: STOCK_MOVEMENT_TYPE_STOCK_ADJUSTMENT,
        quantityChange: adjustmentQuantity,
        affectsSales: false,
        affectsInventoryAge: true,
        reason: normalizedInput.reason,
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        undoStatus: STOCK_MOVEMENT_UNDO_STATUS_NORMAL,
        operationGroupId
      });
    const stockMovementId = readAddId(stockMovementAddResult, "stock movement");

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId: context.member.storeId,
        targetType: "product",
        targetId: product._id,
        action: "adjust",
        summary: "adjust_inventory_stock",
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        relatedProductId: product._id,
        relatedMovementId: stockMovementId
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    return {
      productId: product._id,
      inventoryItem: toInventoryItemResult({
        ...inventoryItem,
        currentStock: normalizedInput.actualStock,
        totalInboundCount,
        stockStatus,
        updatedAt: timestamp
      }),
      adjustmentQuantity,
      ...(stockEntryId === undefined ? {} : { stockEntryId }),
      stockMovementId,
      operationLogId,
      fifoDeductions
    };
  });
}

export async function undoLastInventoryOperation(
  dependencies: ProductDependencies
): Promise<UndoLastInventoryOperationResult> {
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);
  const operationGroupId = getOperationGroupId(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    const storeMovements = await queryCollectionByStore<StockMovementRecord>(
      transaction,
      "stockMovements",
      context.member.storeId
    );
    const latestMovement = findLatestUndoableMovement(storeMovements, context.member.userId);

    if (!latestMovement) {
      throw new ProductError("No undoable inventory operation for current operator.");
    }

    const originalMovements = storeMovements
      .filter(
        (movement) =>
          movement.operationGroupId === latestMovement.operationGroupId &&
          movement.operatorUserId === context.member.userId &&
          movement.undoStatus === STOCK_MOVEMENT_UNDO_STATUS_NORMAL &&
          isUndoableInventoryMovement(movement)
      )
      .sort(compareStockMovementsByTime);

    if (originalMovements.length === 0) {
      throw new ProductError("No undoable inventory operation for current operator.");
    }

    for (const movement of originalMovements) {
      await transaction
        .collection<StockMovementRecord>("stockMovements")
        .doc(movement._id)
        .update({
          data: {
            undoStatus: STOCK_MOVEMENT_UNDO_STATUS_UNDONE
          }
        });
    }

    const reverseMovementIds: string[] = [];

    for (const movement of originalMovements) {
      const reverseMovementAddResult = await transaction
        .collection<StockMovementCreateDocument>("stockMovements")
        .add({
          storeId: context.member.storeId,
          productId: movement.productId,
          inventoryItemId: movement.inventoryItemId,
          operationType: STOCK_MOVEMENT_TYPE_UNDO,
          quantityChange: -movement.quantityChange,
          affectsSales: false,
          affectsInventoryAge: true,
          reason: `undo:${movement.operationType}`,
          operatorUserId: context.member.userId,
          operationTime: timestamp,
          undoStatus: STOCK_MOVEMENT_UNDO_STATUS_NORMAL,
          operationGroupId,
          relatedMovementId: movement._id
        });
      reverseMovementIds.push(readAddId(reverseMovementAddResult, "stock movement"));
    }

    const affectedInventoryKeys = uniqueInventoryKeys(originalMovements);
    const inventoryItems: InventoryItemResult[] = [];

    for (const key of affectedInventoryKeys) {
      inventoryItems.push(
        await recalculateInventoryItemFromLedger(
          transaction,
          context.member.storeId,
          key.productId,
          key.inventoryItemId,
          timestamp
        )
      );
    }

    const relatedMovementId = reverseMovementIds[0];

    if (!relatedMovementId) {
      throw new ProductError("Missing undo stock movement.");
    }

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId: context.member.storeId,
        targetType: "product",
        targetId: latestMovement.productId,
        action: "undo",
        summary: "undo_last_inventory_operation",
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        relatedProductId: latestMovement.productId,
        relatedMovementId
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    return {
      undoneOperationGroupId: latestMovement.operationGroupId,
      undoneMovementIds: originalMovements.map((movement) => movement._id),
      reverseMovementIds,
      inventoryItems,
      operationLogId
    };
  });
}

export async function listProducts(
  input: ListProductsInput,
  dependencies: ProductDependencies
): Promise<ListProductsResult> {
  const normalizedInput = normalizeListProductsInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const products = await queryProductsForCurrentStore(
    dependencies.database,
    context.member.storeId,
    normalizedInput.includeDeleted
  );
  const inventoryItems = await queryCollectionByStore<InventoryItemRecord>(
    dependencies.database,
    "inventoryItems",
    context.member.storeId
  );
  const suppliers = await queryCollectionByStore<SupplierRecord>(
    dependencies.database,
    "suppliers",
    context.member.storeId
  );
  const inventoryByProductId = groupByProductId(inventoryItems);
  const supplierNameById = new Map(suppliers.map((supplier) => [supplier._id, supplier.name]));

  const filtered = products
    .filter((product) =>
      matchesProductListFilters(
        product,
        inventoryByProductId.get(product._id) ?? [],
        normalizedInput
      )
    )
    .slice(0, normalizedInput.limit)
    .map((product) =>
      toProductListItem(
        product,
        inventoryByProductId.get(product._id) ?? [],
        supplierNameById.get(product.supplierId)
      )
    );

  return {
    products: filtered
  };
}

export async function getProductDetail(
  input: GetProductDetailInput,
  dependencies: ProductDependencies
): Promise<ProductDetailResult> {
  const normalizedInput = normalizeGetProductDetailInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const product = await findProductById(
    dependencies.database,
    context.member.storeId,
    normalizedInput.productId,
    normalizedInput.includeDeleted
  );

  if (!product) {
    throw new ProductError("Product does not exist in current store.");
  }

  const inventoryItems = await queryCollectionByProduct<InventoryItemRecord>(
    dependencies.database,
    "inventoryItems",
    context.member.storeId,
    product._id
  );
  const stockEntries = await queryCollectionByProduct<StockEntryCreateDocument & { _id: string }>(
    dependencies.database,
    "stockEntries",
    context.member.storeId,
    product._id
  );
  const stockMovements = await queryCollectionByProduct<StockMovementRecord>(
    dependencies.database,
    "stockMovements",
    context.member.storeId,
    product._id
  );
  const operationLogs = await queryCollectionByProduct<OperationLogRecord>(
    dependencies.database,
    "operationLogs",
    context.member.storeId,
    product._id,
    "targetId"
  );
  const supplier = await findSupplierById(
    dependencies.database,
    context.member.storeId,
    product.supplierId
  );
  const inventoryItemResults = inventoryItems.map(toInventoryItemResult);

  return {
    product: toProductResult(product),
    ...(supplier === undefined ? {} : { supplierName: supplier.name }),
    inventoryItems: inventoryItemResults,
    totalStock: sumCurrentStock(inventoryItems),
    salesSummary: buildSalesSummary(inventoryItems, stockMovements, dependencies),
    inventoryAgeSummary: buildInventoryAgeSummary(stockEntries, dependencies),
    operationLogs: operationLogs
      .sort((left, right) => right.operationTime.localeCompare(left.operationTime))
      .slice(0, 20)
      .map((log) => ({
        id: log._id,
        action: log.action,
        summary: log.summary,
        operatorUserId: log.operatorUserId,
        operationTime: log.operationTime
      }))
  };
}

export async function updateProductInfoAndLocation(
  input: UpdateProductInfoAndLocationInput,
  dependencies: ProductDependencies
): Promise<UpdateProductInfoAndLocationResult> {
  assertNoInventoryUpdateFields(input as unknown as Record<string, unknown>);
  const normalizedInput = normalizeUpdateProductInfoAndLocationInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);

  return dependencies.database.runTransaction(async (transaction) => {
    const product = await findActiveProductById(
      transaction,
      context.member.storeId,
      normalizedInput.productId
    );

    if (!product) {
      throw new ProductError("Product does not exist in current store.");
    }

    if (normalizedInput.supplierId !== undefined) {
      await assertSupplierAvailable(
        transaction,
        context.member.storeId,
        normalizedInput.supplierId
      );
    }

    const updateData = buildProductUpdateData(normalizedInput, timestamp);

    await transaction.collection<ProductRecord>("products").doc(product._id).update({
      data: updateData
    });

    const operationLogAddResult = await transaction
      .collection<OperationLogCreateDocument>("operationLogs")
      .add({
        storeId: context.member.storeId,
        targetType: "product",
        targetId: product._id,
        action: "update",
        summary: "update_product_info_and_location",
        operatorUserId: context.member.userId,
        operationTime: timestamp,
        relatedProductId: product._id
      });
    const operationLogId = readAddId(operationLogAddResult, "operation log");

    return {
      product: toProductResult({
        ...product,
        ...updateData
      }),
      operationLogId
    };
  });
}

export function createProductHandler(dependencies: ProductDependencies) {
  return async function productHandler(event: unknown) {
    if (!isRecord(event)) {
      throw new ProductError("Product input must be an object.");
    }

    switch (event.action) {
      case "createProductWithStockIn":
        return createProductWithStockIn(parseCreateProductWithStockInInput(event), dependencies);
      case "restockExistingProduct":
        return restockExistingProduct(parseRestockExistingProductInput(event), dependencies);
      case "sellOutInventoryItem":
        return sellOutInventoryItem(parseSellOutInventoryItemInput(event), dependencies);
      case "ownerExchangeOutInventoryItem":
        return ownerExchangeOutInventoryItem(
          parseOwnerExchangeOutInventoryItemInput(event),
          dependencies
        );
      case "customerReturnInventoryItem":
        return customerReturnInventoryItem(
          parseCustomerReturnInventoryItemInput(event),
          dependencies
        );
      case "customerExchangeInventoryItem":
        return customerExchangeInventoryItem(
          parseCustomerExchangeInventoryItemInput(event),
          dependencies
        );
      case "adjustInventoryStock":
        return adjustInventoryStock(parseAdjustInventoryStockInput(event), dependencies);
      case "undoLastInventoryOperation":
        return undoLastInventoryOperation(dependencies);
      case "listProducts":
        return listProducts(parseListProductsInput(event), dependencies);
      case "getProductDetail":
        return getProductDetail(parseGetProductDetailInput(event), dependencies);
      case "updateProductInfoAndLocation":
        return updateProductInfoAndLocation(
          parseUpdateProductInfoAndLocationInput(event),
          dependencies
        );
      default:
        throw new ProductError("Unsupported product action.");
    }
  };
}

export function parseCreateProductWithStockInInput(event: unknown): CreateProductWithStockInInput {
  if (!isRecord(event)) {
    throw new ProductError("Create product input must be an object.");
  }

  return normalizeCreateProductWithStockInInput({
    skuCode: event.skuCode,
    primaryCategory: event.primaryCategory,
    secondaryCategory: event.secondaryCategory,
    mainImage: event.mainImage,
    supplierId: event.supplierId,
    purchasePrice: event.purchasePrice,
    stockItems: event.stockItems,
    description: event.description,
    extraImages: event.extraImages,
    locationText: event.locationText,
    locationImage: event.locationImage
  });
}

export function parseRestockExistingProductInput(event: unknown): RestockExistingProductInput {
  if (!isRecord(event)) {
    throw new ProductError("Restock product input must be an object.");
  }

  return normalizeRestockExistingProductInput({
    productId: event.productId,
    supplierId: event.supplierId,
    purchasePrice: event.purchasePrice,
    stockItems: event.stockItems
  });
}

export function parseSellOutInventoryItemInput(event: unknown): SellOutInventoryItemInput {
  if (!isRecord(event)) {
    throw new ProductError("Sell out input must be an object.");
  }

  return normalizeSellOutInventoryItemInput({
    productId: event.productId,
    inventoryItemId: event.inventoryItemId,
    quantity: event.quantity
  });
}

export function parseOwnerExchangeOutInventoryItemInput(
  event: unknown
): OwnerExchangeOutInventoryItemInput {
  if (!isRecord(event)) {
    throw new ProductError("Owner exchange out input must be an object.");
  }

  return normalizeOwnerExchangeOutInventoryItemInput({
    productId: event.productId,
    inventoryItemId: event.inventoryItemId,
    quantity: event.quantity
  });
}

export function parseCustomerReturnInventoryItemInput(
  event: unknown
): CustomerReturnInventoryItemInput {
  if (!isRecord(event)) {
    throw new ProductError("Customer return input must be an object.");
  }

  return normalizeCustomerReturnInventoryItemInput({
    productId: event.productId,
    inventoryItemId: event.inventoryItemId,
    quantity: event.quantity
  });
}

export function parseCustomerExchangeInventoryItemInput(
  event: unknown
): CustomerExchangeInventoryItemInput {
  if (!isRecord(event)) {
    throw new ProductError("Customer exchange input must be an object.");
  }

  return normalizeCustomerExchangeInventoryItemInput({
    returnProductId: event.returnProductId,
    returnInventoryItemId: event.returnInventoryItemId,
    returnQuantity: event.returnQuantity,
    exchangeOutProductId: event.exchangeOutProductId,
    exchangeOutInventoryItemId: event.exchangeOutInventoryItemId,
    exchangeOutQuantity: event.exchangeOutQuantity
  });
}

export function parseAdjustInventoryStockInput(event: unknown): AdjustInventoryStockInput {
  if (!isRecord(event)) {
    throw new ProductError("Stock adjustment input must be an object.");
  }

  return normalizeAdjustInventoryStockInput({
    productId: event.productId,
    inventoryItemId: event.inventoryItemId,
    actualStock: event.actualStock,
    reason: event.reason
  });
}

export function parseListProductsInput(event: unknown): ListProductsInput {
  if (!isRecord(event)) {
    throw new ProductError("List products input must be an object.");
  }

  return normalizeListProductsInput({
    skuCode: event.skuCode,
    description: event.description,
    primaryCategory: event.primaryCategory,
    secondaryCategory: event.secondaryCategory,
    color: event.color,
    size: event.size,
    supplierId: event.supplierId,
    stockStatus: event.stockStatus,
    stagnantStatus: event.stagnantStatus,
    sizeBrokenStatus: event.sizeBrokenStatus,
    includeDeleted: event.includeDeleted,
    limit: event.limit
  });
}

export function parseGetProductDetailInput(event: unknown): GetProductDetailInput {
  if (!isRecord(event)) {
    throw new ProductError("Get product detail input must be an object.");
  }

  return normalizeGetProductDetailInput({
    productId: event.productId,
    includeDeleted: event.includeDeleted
  });
}

export function parseUpdateProductInfoAndLocationInput(
  event: unknown
): UpdateProductInfoAndLocationInput {
  if (!isRecord(event)) {
    throw new ProductError("Update product input must be an object.");
  }

  assertNoInventoryUpdateFields(event);

  return normalizeUpdateProductInfoAndLocationInput({
    productId: event.productId,
    primaryCategory: event.primaryCategory,
    secondaryCategory: event.secondaryCategory,
    description: event.description,
    mainImage: event.mainImage,
    extraImages: event.extraImages,
    supplierId: event.supplierId,
    purchasePrice: event.purchasePrice,
    locationText: event.locationText,
    locationImage: event.locationImage
  });
}

async function getCurrentMemberContext(dependencies: ProductDependencies): Promise<{
  openId: string;
  member: StoreMemberRecord;
}> {
  const openId = await dependencies.getOpenId();

  if (!openId) {
    throw new ProductError("Missing trusted openid from cloud function runtime.");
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
    throw new ProductError("Current user is not bound to a store.");
  }

  return {
    openId,
    member
  };
}

async function assertSkuCodeAvailable(
  database: CloudTransaction,
  storeId: string,
  skuCode: string
): Promise<void> {
  const result = await database
    .collection<ProductRecord>("products")
    .where({
      storeId,
      skuCode
    })
    .limit(1)
    .get();

  if (result.data[0]) {
    throw new ProductError(
      "Product sku code already exists in current store. Use restock instead."
    );
  }
}

async function assertSupplierAvailable(
  database: CloudTransaction,
  storeId: string,
  supplierId: string
): Promise<void> {
  const result = await database
    .collection<SupplierRecord>("suppliers")
    .where({
      _id: supplierId,
      storeId,
      status: "active"
    })
    .limit(1)
    .get();

  if (!result.data[0]) {
    throw new ProductError("Supplier does not exist in current store.");
  }
}

async function findActiveProductById(
  database: CloudTransaction,
  storeId: string,
  productId: string
): Promise<ProductRecord | undefined> {
  const result = await database
    .collection<ProductRecord>("products")
    .where({
      _id: productId,
      storeId,
      deletionStatus: PRODUCT_DELETION_STATUS_ACTIVE
    })
    .limit(1)
    .get();

  return result.data[0];
}

async function findInventoryItemByVariant(
  database: CloudTransaction,
  storeId: string,
  productId: string,
  stockItem: StockInVariantInput
): Promise<InventoryItemRecord | undefined> {
  const filter: Record<string, unknown> = {
    storeId,
    productId,
    size: stockItem.size
  };

  if (stockItem.color !== undefined) {
    filter.color = stockItem.color;
  }

  const result = await database
    .collection<InventoryItemRecord>("inventoryItems")
    .where(filter)
    .limit(20)
    .get();

  return result.data.find((item) => (item.color ?? undefined) === stockItem.color);
}

async function findInventoryItemById(
  database: CloudTransaction,
  storeId: string,
  productId: string,
  inventoryItemId: string
): Promise<InventoryItemRecord | undefined> {
  const result = await database
    .collection<InventoryItemRecord>("inventoryItems")
    .where({
      _id: inventoryItemId,
      storeId,
      productId
    })
    .limit(1)
    .get();

  return result.data[0];
}

async function queryProductsForCurrentStore(
  database: CloudTransaction,
  storeId: string,
  includeDeleted?: boolean
): Promise<ProductRecord[]> {
  const filter: Record<string, unknown> = {
    storeId
  };

  if (!includeDeleted) {
    filter.deletionStatus = PRODUCT_DELETION_STATUS_ACTIVE;
  }

  const result = await database
    .collection<ProductRecord>("products")
    .where(filter)
    .limit(1000)
    .get();

  return result.data;
}

async function findProductById(
  database: CloudTransaction,
  storeId: string,
  productId: string,
  includeDeleted?: boolean
): Promise<ProductRecord | undefined> {
  const filter: Record<string, unknown> = {
    _id: productId,
    storeId
  };

  if (!includeDeleted) {
    filter.deletionStatus = PRODUCT_DELETION_STATUS_ACTIVE;
  }

  const result = await database.collection<ProductRecord>("products").where(filter).limit(1).get();

  return result.data[0];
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

async function queryCollectionByStore<TDocument extends object>(
  database: CloudTransaction,
  collectionName: string,
  storeId: string
): Promise<TDocument[]> {
  const result = await database
    .collection<TDocument>(collectionName)
    .where({
      storeId
    })
    .limit(1000)
    .get();

  return result.data;
}

async function queryCollectionByProduct<TDocument extends object>(
  database: CloudTransaction,
  collectionName: string,
  storeId: string,
  productId: string,
  productIdField = "productId"
): Promise<TDocument[]> {
  const result = await database
    .collection<TDocument>(collectionName)
    .where({
      storeId,
      [productIdField]: productId
    })
    .limit(1000)
    .get();

  return result.data;
}

function groupByProductId(
  inventoryItems: InventoryItemRecord[]
): Map<string, InventoryItemRecord[]> {
  const grouped = new Map<string, InventoryItemRecord[]>();

  for (const item of inventoryItems) {
    const group = grouped.get(item.productId) ?? [];
    group.push(item);
    grouped.set(item.productId, group);
  }

  return grouped;
}

function matchesProductListFilters(
  product: ProductRecord,
  inventoryItems: InventoryItemRecord[],
  filters: Required<Pick<ListProductsInput, "limit">> & Omit<ListProductsInput, "limit">
): boolean {
  if (filters.skuCode && !containsText(product.skuCode, filters.skuCode)) {
    return false;
  }

  if (filters.description && !containsText(product.description ?? "", filters.description)) {
    return false;
  }

  if (filters.primaryCategory && product.primaryCategory !== filters.primaryCategory) {
    return false;
  }

  if (filters.secondaryCategory && product.secondaryCategory !== filters.secondaryCategory) {
    return false;
  }

  if (filters.supplierId && product.supplierId !== filters.supplierId) {
    return false;
  }

  if (
    filters.stagnantStatus &&
    readOptionalString(product, "stagnantStatus") !== filters.stagnantStatus
  ) {
    return false;
  }

  if (filters.color && !inventoryItems.some((item) => item.color === filters.color)) {
    return false;
  }

  if (filters.size && !inventoryItems.some((item) => item.size === filters.size)) {
    return false;
  }

  if (
    filters.stockStatus &&
    !inventoryItems.some((item) => item.stockStatus === filters.stockStatus)
  ) {
    return false;
  }

  if (
    filters.sizeBrokenStatus !== undefined &&
    inventoryItems.some((item) => item.stockStatus === "size_broken") !== filters.sizeBrokenStatus
  ) {
    return false;
  }

  return true;
}

function toProductListItem(
  product: ProductRecord,
  inventoryItems: InventoryItemRecord[],
  supplierName?: string
): ProductListItemResult {
  const stockStatuses = Array.from(new Set(inventoryItems.map((item) => item.stockStatus)));

  return {
    id: product._id,
    storeId: product.storeId,
    skuCode: product.skuCode,
    primaryCategory: product.primaryCategory,
    secondaryCategory: product.secondaryCategory,
    ...(product.description === undefined ? {} : { description: product.description }),
    mainImage: product.mainImage,
    supplierId: product.supplierId,
    ...(supplierName === undefined ? {} : { supplierName }),
    purchasePrice: product.purchasePrice,
    totalStock: sumCurrentStock(inventoryItems),
    locationStatus: product.locationText || product.locationImage ? "set" : "missing",
    ...(product.locationText === undefined ? {} : { locationText: product.locationText }),
    stockStatuses,
    deletionStatus: product.deletionStatus
  };
}

function toProductResult(product: ProductRecord): ProductResult {
  return {
    id: product._id,
    storeId: product.storeId,
    skuCode: product.skuCode,
    primaryCategory: product.primaryCategory,
    secondaryCategory: product.secondaryCategory,
    ...(product.description === undefined ? {} : { description: product.description }),
    mainImage: product.mainImage,
    extraImages: product.extraImages,
    supplierId: product.supplierId,
    purchasePrice: product.purchasePrice,
    ...(product.locationText === undefined ? {} : { locationText: product.locationText }),
    ...(product.locationImage === undefined ? {} : { locationImage: product.locationImage }),
    deletionStatus: product.deletionStatus,
    createdByUserId: product.createdByUserId,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt
  };
}

function toInventoryItemResult(item: InventoryItemRecord): InventoryItemResult {
  return {
    id: item._id,
    storeId: item.storeId,
    productId: item.productId,
    ...(item.color === undefined ? {} : { color: item.color }),
    size: item.size,
    currentStock: item.currentStock,
    totalInboundCount: item.totalInboundCount,
    totalSoldCount: item.totalSoldCount,
    totalOwnerExchangeCount: item.totalOwnerExchangeCount,
    stockStatus: item.stockStatus,
    ...(item.lastSoldAt === undefined ? {} : { lastSoldAt: item.lastSoldAt }),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt
  };
}

function findLatestUndoableMovement(
  stockMovements: StockMovementRecord[],
  operatorUserId: string
): StockMovementRecord | undefined {
  return stockMovements
    .filter(
      (movement) =>
        movement.operatorUserId === operatorUserId &&
        movement.undoStatus === STOCK_MOVEMENT_UNDO_STATUS_NORMAL &&
        isUndoableInventoryMovement(movement)
    )
    .sort((left, right) => compareStockMovementsByTime(right, left))[0];
}

function isUndoableInventoryMovement(movement: StockMovementRecord): boolean {
  return (
    movement.operationType === STOCK_MOVEMENT_TYPE_SELL_OUT ||
    movement.operationType === STOCK_MOVEMENT_TYPE_OWNER_EXCHANGE_OUT ||
    movement.operationType === STOCK_MOVEMENT_TYPE_CUSTOMER_RETURN ||
    movement.operationType === STOCK_MOVEMENT_TYPE_CUSTOMER_EXCHANGE ||
    movement.operationType === STOCK_MOVEMENT_TYPE_STOCK_ADJUSTMENT
  );
}

function compareStockMovementsByTime(
  left: StockMovementRecord,
  right: StockMovementRecord
): number {
  const timeCompare = left.operationTime.localeCompare(right.operationTime);

  if (timeCompare !== 0) {
    return timeCompare;
  }

  return left._id.localeCompare(right._id);
}

function uniqueInventoryKeys(
  stockMovements: StockMovementRecord[]
): Array<{ productId: string; inventoryItemId: string }> {
  const seen = new Set<string>();
  const keys: Array<{ productId: string; inventoryItemId: string }> = [];

  for (const movement of stockMovements) {
    const key = `${movement.productId}\u0000${movement.inventoryItemId}`;

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    keys.push({
      productId: movement.productId,
      inventoryItemId: movement.inventoryItemId
    });
  }

  return keys;
}

async function recalculateInventoryItemFromLedger(
  database: CloudTransaction,
  storeId: string,
  productId: string,
  inventoryItemId: string,
  updatedAt: string
): Promise<InventoryItemResult> {
  const inventoryItem = await findInventoryItemById(database, storeId, productId, inventoryItemId);

  if (!inventoryItem) {
    throw new ProductError("Inventory item does not exist in current store.");
  }

  const stockEntries = (
    await queryCollectionByProduct<StockEntryRecord>(database, "stockEntries", storeId, productId)
  ).filter((entry) => entry.inventoryItemId === inventoryItemId);
  const stockMovements = (
    await queryCollectionByProduct<StockMovementRecord>(
      database,
      "stockMovements",
      storeId,
      productId
    )
  ).filter((movement) => movement.inventoryItemId === inventoryItemId);
  const undoneOperationGroupIds = new Set(
    stockMovements
      .filter((movement) => movement.undoStatus === STOCK_MOVEMENT_UNDO_STATUS_UNDONE)
      .map((movement) => movement.operationGroupId)
  );
  const activeStockEntries = stockEntries.filter(
    (entry) =>
      entry.operationGroupId === undefined || !undoneOperationGroupIds.has(entry.operationGroupId)
  );
  let computedStockEntries = activeStockEntries.map((entry) => ({
    id: entry._id,
    entryDate: entry.entryDate,
    quantity: entry.quantity,
    estimatedRemainingQuantity: entry.quantity
  }));
  const activeNegativeMovements = stockMovements
    .filter(
      (movement) =>
        movement.undoStatus === STOCK_MOVEMENT_UNDO_STATUS_NORMAL &&
        movement.operationType !== STOCK_MOVEMENT_TYPE_UNDO &&
        movement.quantityChange < 0
    )
    .sort(compareStockMovementsByTime);

  for (const movement of activeNegativeMovements) {
    const fifoResult = deductStockEntriesByFifo(
      computedStockEntries,
      Math.abs(movement.quantityChange)
    );

    if (!fifoResult.ok) {
      throw new ProductError("Cannot recalculate inventory ledger after undo.");
    }

    computedStockEntries = fifoResult.stockEntries.map((entry) => ({
      id: entry.id,
      entryDate: entry.entryDate,
      quantity: entry.quantity,
      estimatedRemainingQuantity: entry.estimatedRemainingQuantityAfterDeduction
    }));
  }

  const estimatedRemainingQuantityById = new Map(
    computedStockEntries.map((entry) => [entry.id, entry.estimatedRemainingQuantity])
  );

  for (const entry of stockEntries) {
    const estimatedRemainingQuantity = estimatedRemainingQuantityById.get(entry._id) ?? 0;

    if (entry.estimatedRemainingQuantity !== estimatedRemainingQuantity) {
      await database.collection<StockEntryRecord>("stockEntries").doc(entry._id).update({
        data: {
          estimatedRemainingQuantity
        }
      });
    }
  }

  const activeMovements = stockMovements.filter(
    (movement) =>
      movement.undoStatus === STOCK_MOVEMENT_UNDO_STATUS_NORMAL &&
      movement.operationType !== STOCK_MOVEMENT_TYPE_UNDO
  );
  const currentStock = computedStockEntries.reduce(
    (sum, entry) => sum + entry.estimatedRemainingQuantity,
    0
  );
  const totalInboundCount = activeStockEntries.reduce((sum, entry) => sum + entry.quantity, 0);
  const totalSoldCount = activeMovements
    .filter((movement) => movement.operationType === STOCK_MOVEMENT_TYPE_SELL_OUT)
    .reduce((sum, movement) => sum + Math.abs(movement.quantityChange), 0);
  const totalOwnerExchangeCount = activeMovements
    .filter((movement) => movement.operationType === STOCK_MOVEMENT_TYPE_OWNER_EXCHANGE_OUT)
    .reduce((sum, movement) => sum + Math.abs(movement.quantityChange), 0);
  const lastSoldAt = activeMovements
    .filter((movement) => movement.operationType === STOCK_MOVEMENT_TYPE_SELL_OUT)
    .map((movement) => movement.operationTime)
    .sort((left, right) => right.localeCompare(left))[0];
  const stockStatus = getStockStatusAfterStockOut(currentStock);
  const updateData: Partial<InventoryItemRecord> = {
    currentStock,
    totalInboundCount,
    totalSoldCount,
    totalOwnerExchangeCount,
    stockStatus,
    lastSoldAt,
    updatedAt
  };

  await database.collection<InventoryItemRecord>("inventoryItems").doc(inventoryItem._id).update({
    data: updateData
  });

  return toInventoryItemResult({
    ...inventoryItem,
    ...updateData
  });
}

function buildSalesSummary(
  inventoryItems: InventoryItemRecord[],
  stockMovements: StockMovementRecord[],
  dependencies: ProductDependencies
): SalesSummaryResult {
  const totalSoldCount = inventoryItems.reduce((sum, item) => sum + item.totalSoldCount, 0);
  const nowTime = Date.parse(getTimestamp(dependencies));
  const recentSaleMovements = stockMovements.filter(
    (movement) =>
      movement.operationType === "sell_out" &&
      movement.affectsSales &&
      movement.undoStatus === STOCK_MOVEMENT_UNDO_STATUS_NORMAL
  );

  return {
    totalSoldCount,
    recent14DaysSoldCount: sumRecentSales(recentSaleMovements, nowTime, 14),
    recent30DaysSoldCount: sumRecentSales(recentSaleMovements, nowTime, 30),
    ...readLastSoldAt(inventoryItems)
  };
}

function buildInventoryAgeSummary(
  stockEntries: Array<StockEntryCreateDocument & { _id: string }>,
  dependencies: ProductDependencies
): InventoryAgeSummaryResult {
  const remainingEntries = stockEntries
    .filter((entry) => entry.estimatedRemainingQuantity > 0)
    .sort((left, right) => left.entryDate.localeCompare(right.entryDate));
  const earliestEntryDate = remainingEntries[0]?.entryDate;
  const estimatedRemainingQuantity = remainingEntries.reduce(
    (sum, entry) => sum + entry.estimatedRemainingQuantity,
    0
  );

  return {
    ...(earliestEntryDate === undefined
      ? {}
      : {
          earliestEntryDate,
          oldestInventoryAgeDays: calculateAgeDays(earliestEntryDate, getTimestamp(dependencies))
        }),
    estimatedRemainingQuantity,
    stockEntries: remainingEntries.map((entry) => ({
      id: entry._id,
      inventoryItemId: entry.inventoryItemId,
      entryDate: entry.entryDate,
      quantity: entry.quantity,
      estimatedRemainingQuantity: entry.estimatedRemainingQuantity,
      supplierId: entry.supplierId,
      purchasePrice: entry.purchasePrice
    }))
  };
}

function sumCurrentStock(inventoryItems: InventoryItemRecord[]): number {
  return inventoryItems.reduce((sum, item) => sum + item.currentStock, 0);
}

function sumRecentSales(
  stockMovements: StockMovementRecord[],
  nowTime: number,
  recentDays: number
): number {
  const cutoff = nowTime - recentDays * 24 * 60 * 60 * 1000;

  return stockMovements
    .filter((movement) => Date.parse(movement.operationTime) >= cutoff)
    .reduce((sum, movement) => sum + Math.abs(movement.quantityChange), 0);
}

function readLastSoldAt(inventoryItems: InventoryItemRecord[]): { lastSoldAt?: string } {
  const lastSoldAt = inventoryItems
    .map((item) => readOptionalString(item, "lastSoldAt"))
    .filter((value): value is string => value !== undefined)
    .sort((left, right) => right.localeCompare(left))[0];

  return lastSoldAt === undefined ? {} : { lastSoldAt };
}

function calculateAgeDays(earliestEntryDate: string, now: string): number {
  const diff = Date.parse(now) - Date.parse(earliestEntryDate);

  if (!Number.isFinite(diff) || diff <= 0) {
    return 0;
  }

  return Math.floor(diff / (24 * 60 * 60 * 1000));
}

function containsText(value: string, keyword: string): boolean {
  return value.toLocaleLowerCase().includes(keyword.toLocaleLowerCase());
}

function readOptionalString(value: object, key: string): string | undefined {
  const record = value as Record<string, unknown>;

  return typeof record[key] === "string" ? record[key] : undefined;
}

function normalizeCreateProductWithStockInInput(input: {
  skuCode: unknown;
  primaryCategory: unknown;
  secondaryCategory: unknown;
  mainImage: unknown;
  supplierId: unknown;
  purchasePrice: unknown;
  stockItems: unknown;
  description?: unknown;
  extraImages?: unknown;
  locationText?: unknown;
  locationImage?: unknown;
}): CreateProductWithStockInInput {
  const primaryCategory = normalizePrimaryCategory(input.primaryCategory);
  const secondaryCategory = normalizeSecondaryCategory(primaryCategory, input.secondaryCategory);

  return {
    skuCode: normalizeRequiredString(input.skuCode, "Sku code"),
    primaryCategory,
    secondaryCategory,
    mainImage: normalizeImageRef(input.mainImage, "product_main", "Main image"),
    supplierId: normalizeRequiredString(input.supplierId, "Supplier id"),
    purchasePrice: normalizePurchasePrice(input.purchasePrice),
    stockItems: normalizeStockItems(input.stockItems),
    ...normalizeOptionalString(input.description, "description"),
    extraImages: normalizeExtraImages(input.extraImages),
    ...normalizeOptionalString(input.locationText, "locationText"),
    ...normalizeOptionalLocationImage(input.locationImage)
  };
}

function normalizeRestockExistingProductInput(input: {
  productId: unknown;
  supplierId?: unknown;
  purchasePrice?: unknown;
  stockItems: unknown;
}): RestockExistingProductInput {
  return {
    productId: normalizeRequiredString(input.productId, "Product id"),
    ...(input.supplierId === undefined
      ? {}
      : { supplierId: normalizeRequiredString(input.supplierId, "Supplier id") }),
    ...(input.purchasePrice === undefined
      ? {}
      : { purchasePrice: normalizePurchasePrice(input.purchasePrice) }),
    stockItems: normalizeStockItems(input.stockItems)
  };
}

function normalizeSellOutInventoryItemInput(input: {
  productId: unknown;
  inventoryItemId: unknown;
  quantity: unknown;
}): SellOutInventoryItemInput {
  return {
    productId: normalizeRequiredString(input.productId, "Product id"),
    inventoryItemId: normalizeRequiredString(input.inventoryItemId, "Inventory item id"),
    quantity: normalizeQuantity(input.quantity, "Stock out quantity")
  };
}

function normalizeOwnerExchangeOutInventoryItemInput(input: {
  productId: unknown;
  inventoryItemId: unknown;
  quantity: unknown;
}): OwnerExchangeOutInventoryItemInput {
  return {
    productId: normalizeRequiredString(input.productId, "Product id"),
    inventoryItemId: normalizeRequiredString(input.inventoryItemId, "Inventory item id"),
    quantity: normalizeQuantity(input.quantity, "Owner exchange out quantity")
  };
}

function normalizeCustomerReturnInventoryItemInput(input: {
  productId: unknown;
  inventoryItemId: unknown;
  quantity: unknown;
}): CustomerReturnInventoryItemInput {
  return {
    productId: normalizeRequiredString(input.productId, "Product id"),
    inventoryItemId: normalizeRequiredString(input.inventoryItemId, "Inventory item id"),
    quantity: normalizeQuantity(input.quantity, "Customer return quantity")
  };
}

function normalizeCustomerExchangeInventoryItemInput(input: {
  returnProductId: unknown;
  returnInventoryItemId: unknown;
  returnQuantity: unknown;
  exchangeOutProductId: unknown;
  exchangeOutInventoryItemId: unknown;
  exchangeOutQuantity: unknown;
}): CustomerExchangeInventoryItemInput {
  return {
    returnProductId: normalizeRequiredString(input.returnProductId, "Returned product id"),
    returnInventoryItemId: normalizeRequiredString(
      input.returnInventoryItemId,
      "Returned inventory item id"
    ),
    returnQuantity: normalizeQuantity(input.returnQuantity, "Customer exchange return quantity"),
    exchangeOutProductId: normalizeRequiredString(
      input.exchangeOutProductId,
      "Exchange out product id"
    ),
    exchangeOutInventoryItemId: normalizeRequiredString(
      input.exchangeOutInventoryItemId,
      "Exchange out inventory item id"
    ),
    exchangeOutQuantity: normalizeQuantity(
      input.exchangeOutQuantity,
      "Customer exchange out quantity"
    )
  };
}

function normalizeAdjustInventoryStockInput(input: {
  productId: unknown;
  inventoryItemId: unknown;
  actualStock: unknown;
  reason: unknown;
}): AdjustInventoryStockInput {
  return {
    productId: normalizeRequiredString(input.productId, "Product id"),
    inventoryItemId: normalizeRequiredString(input.inventoryItemId, "Inventory item id"),
    actualStock: normalizeActualStock(input.actualStock),
    reason: normalizeRequiredString(input.reason, "Stock adjustment reason")
  };
}

function normalizeListProductsInput(input: {
  skuCode?: unknown;
  description?: unknown;
  primaryCategory?: unknown;
  secondaryCategory?: unknown;
  color?: unknown;
  size?: unknown;
  supplierId?: unknown;
  stockStatus?: unknown;
  stagnantStatus?: unknown;
  sizeBrokenStatus?: unknown;
  includeDeleted?: unknown;
  limit?: unknown;
}): Required<Pick<ListProductsInput, "limit">> & Omit<ListProductsInput, "limit"> {
  const primaryCategory =
    input.primaryCategory === undefined
      ? undefined
      : normalizePrimaryCategory(input.primaryCategory);
  const secondaryCategory =
    input.secondaryCategory === undefined
      ? undefined
      : normalizeSecondaryCategoryForFilter(input.secondaryCategory);

  return {
    ...normalizeOptionalStringFilter(input.skuCode, "skuCode"),
    ...normalizeOptionalStringFilter(input.description, "description"),
    ...(primaryCategory === undefined ? {} : { primaryCategory }),
    ...(secondaryCategory === undefined ? {} : { secondaryCategory }),
    ...normalizeOptionalStringFilter(input.color, "color"),
    ...normalizeOptionalStringFilter(input.size, "size"),
    ...normalizeOptionalStringFilter(input.supplierId, "supplierId"),
    ...(input.stockStatus === undefined
      ? {}
      : { stockStatus: normalizeStockStatus(input.stockStatus) }),
    ...normalizeOptionalStringFilter(input.stagnantStatus, "stagnantStatus"),
    ...normalizeOptionalBoolean(input.sizeBrokenStatus, "sizeBrokenStatus"),
    ...normalizeOptionalBoolean(input.includeDeleted, "includeDeleted"),
    limit: normalizeQueryLimit(input.limit)
  };
}

function normalizeGetProductDetailInput(input: {
  productId: unknown;
  includeDeleted?: unknown;
}): GetProductDetailInput {
  return {
    productId: normalizeRequiredString(input.productId, "Product id"),
    ...normalizeOptionalBoolean(input.includeDeleted, "includeDeleted")
  };
}

function normalizeUpdateProductInfoAndLocationInput(input: {
  productId: unknown;
  primaryCategory?: unknown;
  secondaryCategory?: unknown;
  description?: unknown;
  mainImage?: unknown;
  extraImages?: unknown;
  supplierId?: unknown;
  purchasePrice?: unknown;
  locationText?: unknown;
  locationImage?: unknown;
}): UpdateProductInfoAndLocationInput {
  const hasPrimaryCategory = input.primaryCategory !== undefined;
  const hasSecondaryCategory = input.secondaryCategory !== undefined;

  if (hasPrimaryCategory !== hasSecondaryCategory) {
    throw new ProductError("Product primary and secondary category must be updated together.");
  }

  const primaryCategory = hasPrimaryCategory
    ? normalizePrimaryCategory(input.primaryCategory)
    : undefined;
  const secondaryCategory =
    primaryCategory === undefined
      ? undefined
      : normalizeSecondaryCategory(primaryCategory, input.secondaryCategory);
  const normalizedInput: UpdateProductInfoAndLocationInput = {
    productId: normalizeRequiredString(input.productId, "Product id"),
    ...(primaryCategory === undefined ? {} : { primaryCategory }),
    ...(secondaryCategory === undefined ? {} : { secondaryCategory }),
    ...(input.description === undefined
      ? {}
      : normalizeOptionalString(input.description, "description")),
    ...(input.mainImage === undefined
      ? {}
      : { mainImage: normalizeImageRef(input.mainImage, "product_main", "Main image") }),
    ...(input.extraImages === undefined
      ? {}
      : { extraImages: normalizeExtraImages(input.extraImages) }),
    ...(input.supplierId === undefined
      ? {}
      : { supplierId: normalizeRequiredString(input.supplierId, "Supplier id") }),
    ...(input.purchasePrice === undefined
      ? {}
      : { purchasePrice: normalizePurchasePrice(input.purchasePrice) }),
    ...(input.locationText === undefined
      ? {}
      : normalizeOptionalString(input.locationText, "locationText")),
    ...(input.locationImage === undefined
      ? {}
      : { locationImage: normalizeImageRef(input.locationImage, "location", "Location image") })
  };

  if (!hasProductUpdateField(normalizedInput)) {
    throw new ProductError("At least one product field is required.");
  }

  return normalizedInput;
}

function buildProductUpdateData(
  input: UpdateProductInfoAndLocationInput,
  updatedAt: string
): Partial<ProductRecord> {
  return {
    ...(input.primaryCategory === undefined ? {} : { primaryCategory: input.primaryCategory }),
    ...(input.secondaryCategory === undefined
      ? {}
      : { secondaryCategory: input.secondaryCategory }),
    ...(input.description === undefined ? {} : { description: input.description }),
    ...(input.mainImage === undefined ? {} : { mainImage: input.mainImage }),
    ...(input.extraImages === undefined ? {} : { extraImages: input.extraImages }),
    ...(input.supplierId === undefined ? {} : { supplierId: input.supplierId }),
    ...(input.purchasePrice === undefined ? {} : { purchasePrice: input.purchasePrice }),
    ...(input.locationText === undefined ? {} : { locationText: input.locationText }),
    ...(input.locationImage === undefined ? {} : { locationImage: input.locationImage }),
    updatedAt
  };
}

function hasProductUpdateField(input: UpdateProductInfoAndLocationInput): boolean {
  return (
    input.primaryCategory !== undefined ||
    input.secondaryCategory !== undefined ||
    input.description !== undefined ||
    input.mainImage !== undefined ||
    input.extraImages !== undefined ||
    input.supplierId !== undefined ||
    input.purchasePrice !== undefined ||
    input.locationText !== undefined ||
    input.locationImage !== undefined
  );
}

function assertNoInventoryUpdateFields(input: Record<string, unknown>): void {
  const inventoryFields = [
    "currentStock",
    "totalInboundCount",
    "totalSoldCount",
    "totalOwnerExchangeCount",
    "stockStatus",
    "inventoryItems",
    "stockItems",
    "stockEntries",
    "stockMovements"
  ];

  if (inventoryFields.some((fieldName) => Object.hasOwn(input, fieldName))) {
    throw new ProductError("Product update cannot change inventory fields.");
  }
}

function normalizePrimaryCategory(value: unknown): ProductPrimaryCategory {
  if (value === "menswear" || value === "womenswear") {
    return value;
  }

  throw new ProductError("Product primary category is required.");
}

function normalizeSecondaryCategory(
  primaryCategory: ProductPrimaryCategory,
  value: unknown
): ProductSecondaryCategory {
  if (typeof value !== "string") {
    throw new ProductError("Product secondary category is required.");
  }

  const secondaryCategory = value.trim();
  const validCategories =
    primaryCategory === "menswear"
      ? new Set(["top", "outerwear", "pants"])
      : new Set(["top", "outerwear", "skirt", "pants"]);

  if (!validCategories.has(secondaryCategory)) {
    throw new ProductError("Product secondary category does not match primary category.");
  }

  return secondaryCategory as ProductSecondaryCategory;
}

function normalizeSecondaryCategoryForFilter(value: unknown): ProductSecondaryCategory {
  if (typeof value !== "string") {
    throw new ProductError("Product secondary category is required.");
  }

  const secondaryCategory = value.trim();
  const validCategories = new Set(["top", "outerwear", "pants", "skirt"]);

  if (!validCategories.has(secondaryCategory)) {
    throw new ProductError("Product secondary category is required.");
  }

  return secondaryCategory as ProductSecondaryCategory;
}

function normalizeStockStatus(value: unknown): StockStatus {
  if (
    value === "normal" ||
    value === "low_stock" ||
    value === "out_of_stock" ||
    value === "size_broken"
  ) {
    return value;
  }

  throw new ProductError("Stock status is invalid.");
}

function normalizePurchasePrice(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new ProductError("Purchase price is required.");
  }

  return Math.round(value * 100) / 100;
}

function normalizeStockItems(value: unknown): StockInVariantInput[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ProductError("At least one stock item is required.");
  }

  const seen = new Set<string>();

  return value.map((item) => {
    if (!isRecord(item)) {
      throw new ProductError("Stock item must be an object.");
    }

    const color = normalizeOptionalValue(item.color);
    const size = normalizeRequiredString(item.size, "Size");
    const quantity = normalizeQuantity(item.quantity);
    const duplicateKey = `${color ?? ""}\u0000${size}`;

    if (seen.has(duplicateKey)) {
      throw new ProductError("Duplicate color and size stock item.");
    }

    seen.add(duplicateKey);

    return {
      ...(color === undefined ? {} : { color }),
      size,
      quantity
    };
  });
}

function normalizeQuantity(value: unknown, label = "Stock quantity"): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw new ProductError(`${label} must be a positive integer.`);
  }

  return value;
}

function normalizeActualStock(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new ProductError("Actual stock must be a non-negative integer.");
  }

  return value;
}

function normalizeRequiredString(value: unknown, label: string): string {
  if (typeof value !== "string") {
    throw new ProductError(`${label} is required.`);
  }

  const normalized = value.trim();

  if (!normalized) {
    throw new ProductError(`${label} is required.`);
  }

  return normalized;
}

function normalizeOptionalValue(value: unknown): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new ProductError("Optional text value must be a string.");
  }

  const normalized = value.trim();

  return normalized || undefined;
}

function normalizeOptionalString(
  value: unknown,
  fieldName: "description" | "locationText"
): { description?: string } | { locationText?: string } {
  const normalized = normalizeOptionalValue(value);

  if (normalized === undefined) {
    return {};
  }

  return {
    [fieldName]: normalized
  };
}

function normalizeOptionalStringFilter<TKey extends keyof ListProductsInput>(
  value: unknown,
  fieldName: TKey
): Partial<Pick<ListProductsInput, TKey>> {
  const normalized = normalizeOptionalValue(value);

  if (normalized === undefined) {
    return {};
  }

  return {
    [fieldName]: normalized
  } as Partial<Pick<ListProductsInput, TKey>>;
}

function normalizeOptionalBoolean(
  value: unknown,
  fieldName: "sizeBrokenStatus" | "includeDeleted"
): { sizeBrokenStatus?: boolean } | { includeDeleted?: boolean } {
  if (value === undefined || value === null) {
    return {};
  }

  if (typeof value !== "boolean") {
    throw new ProductError(`${fieldName} must be a boolean.`);
  }

  return {
    [fieldName]: value
  };
}

function normalizeQueryLimit(value: unknown): number {
  if (value === undefined || value === null) {
    return 50;
  }

  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0 || value > 100) {
    throw new ProductError("Query limit must be an integer from 1 to 100.");
  }

  return value;
}

function normalizeExtraImages(value: unknown): CloudImageRefInput[] {
  if (value === undefined || value === null) {
    return [];
  }

  if (!Array.isArray(value)) {
    throw new ProductError("Extra images must be an array.");
  }

  return value.map((image) => normalizeImageRef(image, "product_extra", "Extra image"));
}

function normalizeOptionalLocationImage(value: unknown): { locationImage?: CloudImageRefInput } {
  if (value === undefined || value === null) {
    return {};
  }

  return {
    locationImage: normalizeImageRef(value, "location", "Location image")
  };
}

function normalizeImageRef(
  value: unknown,
  expectedUsage: CloudImageRefInput["usage"],
  label: string
): CloudImageRefInput {
  if (!isRecord(value)) {
    throw new ProductError(`${label} is required.`);
  }

  const image: CloudImageRefInput = {
    fileId: normalizeRequiredString(value.fileId, `${label} file id`),
    cloudPath: normalizeRequiredString(value.cloudPath, `${label} cloud path`),
    usage: normalizeImageUsage(value.usage, expectedUsage, label),
    uploadedByUserId: normalizeRequiredString(
      value.uploadedByUserId,
      `${label} uploaded by user id`
    ),
    uploadedAt: normalizeRequiredString(value.uploadedAt, `${label} uploaded at`),
    ...normalizeImageOptionalField(value.thumbnailFileId, "thumbnailFileId"),
    ...normalizeImageOptionalField(value.thumbnailCloudPath, "thumbnailCloudPath"),
    ...normalizeImageOptionalField(value.compressedFileId, "compressedFileId"),
    ...normalizeImageOptionalField(value.compressedCloudPath, "compressedCloudPath")
  };

  return image;
}

function normalizeImageUsage(
  value: unknown,
  expectedUsage: CloudImageRefInput["usage"],
  label: string
): CloudImageRefInput["usage"] {
  if (value !== expectedUsage) {
    throw new ProductError(`${label} usage must be ${expectedUsage}.`);
  }

  return expectedUsage;
}

function normalizeImageOptionalField(
  value: unknown,
  fieldName: "thumbnailFileId" | "thumbnailCloudPath" | "compressedFileId" | "compressedCloudPath"
): Partial<CloudImageRefInput> {
  const normalized = normalizeOptionalValue(value);

  if (normalized === undefined) {
    return {};
  }

  return {
    [fieldName]: normalized
  };
}

function getInitialStockStatus(quantity: number): StockStatus {
  if (quantity <= 2) {
    return "low_stock";
  }

  return "normal";
}

function getStockStatusAfterStockOut(quantity: number): StockStatus {
  if (quantity === 0) {
    return "out_of_stock";
  }

  return getInitialStockStatus(quantity);
}

function getTimestamp(dependencies: ProductDependencies): string {
  const now = dependencies.now ?? (() => new Date().toISOString());

  return now();
}

function getOperationGroupId(dependencies: ProductDependencies): string {
  const randomId =
    dependencies.randomId ??
    (() => {
      return Math.random().toString(36).slice(2, 10);
    });

  return normalizeRequiredString(randomId(), "Operation group id");
}

function readAddId(result: AddResult, label: string): string {
  const id = result.id ?? result._id;

  if (!id) {
    throw new ProductError(`Missing created ${label} id.`);
  }

  return id;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
