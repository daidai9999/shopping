import type {
  CloudImageRef,
  CustomDictionaryType,
  ListItemSource,
  ListItemStatus,
  ListSuggestionReason,
  ListType,
  OperationAction,
  OperationTargetType,
  OperatorRole,
  ProductDeletionStatus,
  ProductPrimaryCategory,
  StockEntrySource,
  StockMovementType,
  StockMovementUndoStatus,
  StockStatus,
  StoreMemberJoinMethod,
  StoreMemberStatus,
  SupplierStatus
} from "../types";

export const OPERATOR_ROLE = {
  OWNER: "owner",
  OWNER_WIFE: "owner_wife"
} as const satisfies Record<string, OperatorRole>;

export const OPERATOR_ROLES = [
  OPERATOR_ROLE.OWNER,
  OPERATOR_ROLE.OWNER_WIFE
] as const satisfies readonly OperatorRole[];

export const STORE_MEMBER_JOIN_METHOD = {
  CREATED: "created",
  INVITE_CODE: "invite_code"
} as const satisfies Record<string, StoreMemberJoinMethod>;

export const STORE_MEMBER_JOIN_METHODS = [
  STORE_MEMBER_JOIN_METHOD.CREATED,
  STORE_MEMBER_JOIN_METHOD.INVITE_CODE
] as const satisfies readonly StoreMemberJoinMethod[];

export const STORE_MEMBER_STATUS = {
  ACTIVE: "active",
  EXITED: "exited"
} as const satisfies Record<string, StoreMemberStatus>;

export const STORE_MEMBER_STATUSES = [
  STORE_MEMBER_STATUS.ACTIVE,
  STORE_MEMBER_STATUS.EXITED
] as const satisfies readonly StoreMemberStatus[];

export const SUPPLIER_STATUS = {
  ACTIVE: "active",
  DISABLED: "disabled"
} as const satisfies Record<string, SupplierStatus>;

export const SUPPLIER_STATUSES = [
  SUPPLIER_STATUS.ACTIVE,
  SUPPLIER_STATUS.DISABLED
] as const satisfies readonly SupplierStatus[];

export const PRODUCT_PRIMARY_CATEGORY = {
  MENSWEAR: "menswear",
  WOMENSWEAR: "womenswear"
} as const satisfies Record<string, ProductPrimaryCategory>;

export const PRODUCT_PRIMARY_CATEGORIES = [
  PRODUCT_PRIMARY_CATEGORY.MENSWEAR,
  PRODUCT_PRIMARY_CATEGORY.WOMENSWEAR
] as const satisfies readonly ProductPrimaryCategory[];

export const PRODUCT_SUBCATEGORY_BY_PRIMARY_CATEGORY = {
  menswear: ["top", "outerwear", "pants"],
  womenswear: ["top", "outerwear", "skirt", "pants"]
} as const;

export const PRODUCT_DELETION_STATUS = {
  ACTIVE: "active",
  DELETED: "deleted"
} as const satisfies Record<string, ProductDeletionStatus>;

export const PRODUCT_DELETION_STATUSES = [
  PRODUCT_DELETION_STATUS.ACTIVE,
  PRODUCT_DELETION_STATUS.DELETED
] as const satisfies readonly ProductDeletionStatus[];

export const STOCK_STATUS = {
  NORMAL: "normal",
  LOW_STOCK: "low_stock",
  OUT_OF_STOCK: "out_of_stock",
  SIZE_BROKEN: "size_broken"
} as const satisfies Record<string, StockStatus>;

export const STOCK_STATUSES = [
  STOCK_STATUS.NORMAL,
  STOCK_STATUS.LOW_STOCK,
  STOCK_STATUS.OUT_OF_STOCK,
  STOCK_STATUS.SIZE_BROKEN
] as const satisfies readonly StockStatus[];

export const STOCK_ENTRY_SOURCE = {
  NEW_PRODUCT_STOCK_IN: "new_product_stock_in",
  RESTOCK: "restock",
  CUSTOMER_RETURN: "customer_return",
  STOCK_ADJUSTMENT_INCREASE: "stock_adjustment_increase"
} as const satisfies Record<string, StockEntrySource>;

export const STOCK_ENTRY_SOURCES = [
  STOCK_ENTRY_SOURCE.NEW_PRODUCT_STOCK_IN,
  STOCK_ENTRY_SOURCE.RESTOCK,
  STOCK_ENTRY_SOURCE.CUSTOMER_RETURN,
  STOCK_ENTRY_SOURCE.STOCK_ADJUSTMENT_INCREASE
] as const satisfies readonly StockEntrySource[];

export const STOCK_MOVEMENT_TYPE = {
  STOCK_IN: "stock_in",
  SELL_OUT: "sell_out",
  OWNER_EXCHANGE_OUT: "owner_exchange_out",
  CUSTOMER_RETURN: "customer_return",
  CUSTOMER_EXCHANGE: "customer_exchange",
  STOCK_ADJUSTMENT: "stock_adjustment",
  UNDO: "undo"
} as const satisfies Record<string, StockMovementType>;

export const STOCK_MOVEMENT_TYPES = [
  STOCK_MOVEMENT_TYPE.STOCK_IN,
  STOCK_MOVEMENT_TYPE.SELL_OUT,
  STOCK_MOVEMENT_TYPE.OWNER_EXCHANGE_OUT,
  STOCK_MOVEMENT_TYPE.CUSTOMER_RETURN,
  STOCK_MOVEMENT_TYPE.CUSTOMER_EXCHANGE,
  STOCK_MOVEMENT_TYPE.STOCK_ADJUSTMENT,
  STOCK_MOVEMENT_TYPE.UNDO
] as const satisfies readonly StockMovementType[];

export const STOCK_MOVEMENT_UNDO_STATUS = {
  NORMAL: "normal",
  UNDONE: "undone"
} as const satisfies Record<string, StockMovementUndoStatus>;

export const STOCK_MOVEMENT_UNDO_STATUSES = [
  STOCK_MOVEMENT_UNDO_STATUS.NORMAL,
  STOCK_MOVEMENT_UNDO_STATUS.UNDONE
] as const satisfies readonly StockMovementUndoStatus[];

export const LIST_TYPE = {
  PURCHASE: "purchase",
  EXCHANGE: "exchange"
} as const satisfies Record<string, ListType>;

export const LIST_TYPES = [
  LIST_TYPE.PURCHASE,
  LIST_TYPE.EXCHANGE
] as const satisfies readonly ListType[];

export const LIST_SUGGESTION_REASON = {
  HOT: "hot",
  SHORTAGE: "shortage",
  SIZE_BROKEN: "size_broken",
  STAGNANT: "stagnant",
  SEVERE_STAGNANT: "severe_stagnant"
} as const satisfies Record<string, ListSuggestionReason>;

export const LIST_SUGGESTION_REASONS = [
  LIST_SUGGESTION_REASON.HOT,
  LIST_SUGGESTION_REASON.SHORTAGE,
  LIST_SUGGESTION_REASON.SIZE_BROKEN,
  LIST_SUGGESTION_REASON.STAGNANT,
  LIST_SUGGESTION_REASON.SEVERE_STAGNANT
] as const satisfies readonly ListSuggestionReason[];

export const LIST_ITEM_SOURCE = {
  SYSTEM: "system",
  MANUAL: "manual"
} as const satisfies Record<string, ListItemSource>;

export const LIST_ITEM_SOURCES = [
  LIST_ITEM_SOURCE.SYSTEM,
  LIST_ITEM_SOURCE.MANUAL
] as const satisfies readonly ListItemSource[];

export const LIST_ITEM_STATUS = {
  PENDING: "pending",
  PACKED: "packed",
  PURCHASED: "purchased",
  EXCHANGED: "exchanged",
  SKIPPED: "skipped"
} as const satisfies Record<string, ListItemStatus>;

export const LIST_ITEM_STATUSES = [
  LIST_ITEM_STATUS.PENDING,
  LIST_ITEM_STATUS.PACKED,
  LIST_ITEM_STATUS.PURCHASED,
  LIST_ITEM_STATUS.EXCHANGED,
  LIST_ITEM_STATUS.SKIPPED
] as const satisfies readonly ListItemStatus[];

export const OPERATION_TARGET_TYPE = {
  PRODUCT: "product",
  INVENTORY: "inventory",
  SUPPLIER: "supplier",
  LIST: "list",
  STORE: "store"
} as const satisfies Record<string, OperationTargetType>;

export const OPERATION_TARGET_TYPES = [
  OPERATION_TARGET_TYPE.PRODUCT,
  OPERATION_TARGET_TYPE.INVENTORY,
  OPERATION_TARGET_TYPE.SUPPLIER,
  OPERATION_TARGET_TYPE.LIST,
  OPERATION_TARGET_TYPE.STORE
] as const satisfies readonly OperationTargetType[];

export const OPERATION_ACTION = {
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  RESTORE: "restore",
  STOCK_IN: "stock_in",
  STOCK_OUT: "stock_out",
  ADJUST: "adjust",
  MARK: "mark",
  UNDO: "undo"
} as const satisfies Record<string, OperationAction>;

export const OPERATION_ACTIONS = [
  OPERATION_ACTION.CREATE,
  OPERATION_ACTION.UPDATE,
  OPERATION_ACTION.DELETE,
  OPERATION_ACTION.RESTORE,
  OPERATION_ACTION.STOCK_IN,
  OPERATION_ACTION.STOCK_OUT,
  OPERATION_ACTION.ADJUST,
  OPERATION_ACTION.MARK,
  OPERATION_ACTION.UNDO
] as const satisfies readonly OperationAction[];

export const CUSTOM_DICTIONARY_TYPE = {
  COLOR: "color",
  SIZE: "size"
} as const satisfies Record<string, CustomDictionaryType>;

export const CUSTOM_DICTIONARY_TYPES = [
  CUSTOM_DICTIONARY_TYPE.COLOR,
  CUSTOM_DICTIONARY_TYPE.SIZE
] as const satisfies readonly CustomDictionaryType[];

export const DEFAULT_COLOR_VALUES = [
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

export const DEFAULT_SIZE_VALUES = ["S", "M", "L", "XL", "XXL", "XXXL", "one_size"] as const;

export const CLOUD_IMAGE_USAGE = {
  PRODUCT_MAIN: "product_main",
  PRODUCT_EXTRA: "product_extra",
  LOCATION: "location"
} as const satisfies Record<string, CloudImageRef["usage"]>;

export const CLOUD_IMAGE_USAGES = [
  CLOUD_IMAGE_USAGE.PRODUCT_MAIN,
  CLOUD_IMAGE_USAGE.PRODUCT_EXTRA,
  CLOUD_IMAGE_USAGE.LOCATION
] as const satisfies readonly CloudImageRef["usage"][];
