export type EntityId = string;
export type StoreId = EntityId;
export type UserId = EntityId;
export type OpenId = string;
export type ISODateTimeString = string;

export interface StoreScoped {
  storeId: StoreId;
}

export interface AuditFields {
  createdAt: ISODateTimeString;
  updatedAt: ISODateTimeString;
}

export interface OperatorFields {
  createdByUserId: UserId;
}

export interface CloudImageRef {
  fileId: string;
  cloudPath: string;
  usage: "product_main" | "product_extra" | "location";
  uploadedByUserId: UserId;
  uploadedAt: ISODateTimeString;
  thumbnailFileId?: string;
  thumbnailCloudPath?: string;
  compressedFileId?: string;
  compressedCloudPath?: string;
}

export interface Store extends AuditFields {
  id: StoreId;
  name: string;
  inviteCode: string;
  memberCount: number;
  createdByUserId: UserId;
}

export type OperatorRole = "owner" | "owner_wife";
export type StoreMemberJoinMethod = "created" | "invite_code";
export type StoreMemberStatus = "active" | "exited";

export interface StoreMember extends StoreScoped {
  id: EntityId;
  userId: UserId;
  openId: OpenId;
  operatorRole: OperatorRole;
  joinMethod: StoreMemberJoinMethod;
  joinedAt: ISODateTimeString;
  status: StoreMemberStatus;
}

export type SupplierStatus = "active" | "disabled";

export interface Supplier extends StoreScoped, AuditFields, OperatorFields {
  id: EntityId;
  name: string;
  note?: string;
  status: SupplierStatus;
}

export type ProductPrimaryCategory = "menswear" | "womenswear";
export type MenswearSubcategory = "top" | "outerwear" | "pants";
export type WomenswearSubcategory = "top" | "outerwear" | "skirt" | "pants";

export type ProductCategory =
  | {
      primaryCategory: "menswear";
      secondaryCategory: MenswearSubcategory;
    }
  | {
      primaryCategory: "womenswear";
      secondaryCategory: WomenswearSubcategory;
    };

export type ProductDeletionStatus = "active" | "deleted";

export type Product = StoreScoped &
  AuditFields &
  OperatorFields &
  ProductCategory & {
    id: EntityId;
    skuCode: string;
    description?: string;
    mainImage: CloudImageRef;
    extraImages: CloudImageRef[];
    supplierId: EntityId;
    purchasePrice: number;
    locationText?: string;
    locationImage?: CloudImageRef;
    deletionStatus: ProductDeletionStatus;
    deletedAt?: ISODateTimeString;
  };

export type StockStatus = "normal" | "low_stock" | "out_of_stock" | "size_broken";

export interface InventoryItem extends StoreScoped, AuditFields {
  id: EntityId;
  productId: EntityId;
  color?: string;
  size: string;
  currentStock: number;
  totalInboundCount: number;
  totalSoldCount: number;
  totalOwnerExchangeCount: number;
  lastSoldAt?: ISODateTimeString;
  stockStatus: StockStatus;
}

export type StockEntrySource =
  | "new_product_stock_in"
  | "restock"
  | "customer_return"
  | "stock_adjustment_increase";

export interface StockEntry extends StoreScoped {
  id: EntityId;
  productId: EntityId;
  inventoryItemId: EntityId;
  source: StockEntrySource;
  entryDate: ISODateTimeString;
  quantity: number;
  estimatedRemainingQuantity: number;
  supplierId: EntityId;
  purchasePrice: number;
  operatorUserId: UserId;
  createdAt: ISODateTimeString;
}

export type StockMovementType =
  | "stock_in"
  | "sell_out"
  | "owner_exchange_out"
  | "customer_return"
  | "customer_exchange"
  | "stock_adjustment"
  | "undo";

export type StockMovementUndoStatus = "normal" | "undone";

export interface StockMovement extends StoreScoped {
  id: EntityId;
  productId: EntityId;
  inventoryItemId: EntityId;
  operationType: StockMovementType;
  quantityChange: number;
  affectsSales: boolean;
  affectsInventoryAge: boolean;
  reason?: string;
  operatorUserId: UserId;
  operationTime: ISODateTimeString;
  undoStatus: StockMovementUndoStatus;
  relatedMovementId?: EntityId;
  operationGroupId?: EntityId;
}

export type ListType = "purchase" | "exchange";
export type ListSuggestionReason =
  | "hot"
  | "shortage"
  | "size_broken"
  | "stagnant"
  | "severe_stagnant";
export type ListItemSource = "system" | "manual";
export type ListItemStatus = "pending" | "packed" | "purchased" | "exchanged" | "skipped";

export interface ListOverride extends StoreScoped, AuditFields {
  id: EntityId;
  listType: ListType;
  productId: EntityId;
  inventoryItemId: EntityId;
  suggestedQuantity: number;
  actualHandledQuantity?: number;
  suggestionReason: ListSuggestionReason;
  supplierId: EntityId;
  source: ListItemSource;
  status: ListItemStatus;
  manualOverride: boolean;
  processingDate: string;
  operatorUserId?: UserId;
}

export type OperationTargetType = "product" | "inventory" | "supplier" | "list" | "store";
export type OperationAction =
  | "create"
  | "update"
  | "delete"
  | "restore"
  | "stock_in"
  | "stock_out"
  | "adjust"
  | "mark"
  | "undo";

export interface OperationLog extends StoreScoped {
  id: EntityId;
  targetType: OperationTargetType;
  targetId: EntityId;
  action: OperationAction;
  summary: string;
  operatorUserId: UserId;
  operationTime: ISODateTimeString;
  relatedMovementId?: EntityId;
  relatedProductId?: EntityId;
}

export type CustomDictionaryType = "color" | "size";

export interface CustomDictionaryItem extends StoreScoped, AuditFields {
  id: EntityId;
  dictionaryType: CustomDictionaryType;
  value: string;
  createdByUserId: UserId;
  enabled: boolean;
}
