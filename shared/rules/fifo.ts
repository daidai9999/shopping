export interface FifoStockEntryInput {
  id: string;
  entryDate: string;
  quantity: number;
  estimatedRemainingQuantity: number;
}

export interface FifoStockEntryResult extends FifoStockEntryInput {
  estimatedRemainingQuantityAfterDeduction: number;
}

export interface FifoDeductionItem {
  stockEntryId: string;
  quantityDeducted: number;
}

export interface FifoDeductionSuccess {
  ok: true;
  requestedQuantity: number;
  totalAvailableQuantity: number;
  deductions: FifoDeductionItem[];
  stockEntries: FifoStockEntryResult[];
}

export interface FifoDeductionFailure {
  ok: false;
  reason: "insufficient_stock";
  requestedQuantity: number;
  totalAvailableQuantity: number;
  stockEntries: FifoStockEntryResult[];
}

export type FifoDeductionResult = FifoDeductionSuccess | FifoDeductionFailure;

export function deductStockEntriesByFifo(
  stockEntries: FifoStockEntryInput[],
  deductionQuantity: number
): FifoDeductionResult {
  assertPositiveInteger(deductionQuantity, "Deduction quantity");

  const normalizedEntries = stockEntries.map(normalizeStockEntry);
  const totalAvailableQuantity = normalizedEntries.reduce(
    (sum, entry) => sum + entry.estimatedRemainingQuantity,
    0
  );
  const stockEntriesBeforeDeduction = normalizedEntries.map(toStockEntryResult);

  if (deductionQuantity > totalAvailableQuantity) {
    return {
      ok: false,
      reason: "insufficient_stock",
      requestedQuantity: deductionQuantity,
      totalAvailableQuantity,
      stockEntries: stockEntriesBeforeDeduction
    };
  }

  let remainingToDeduct = deductionQuantity;
  const remainingQuantityById = new Map(
    normalizedEntries.map((entry) => [entry.id, entry.estimatedRemainingQuantity])
  );
  const deductions: FifoDeductionItem[] = [];

  for (const entry of [...normalizedEntries].sort(compareFifoStockEntries)) {
    if (remainingToDeduct === 0) {
      break;
    }

    const quantityDeducted = Math.min(entry.estimatedRemainingQuantity, remainingToDeduct);

    if (quantityDeducted === 0) {
      continue;
    }

    remainingQuantityById.set(entry.id, entry.estimatedRemainingQuantity - quantityDeducted);
    deductions.push({
      stockEntryId: entry.id,
      quantityDeducted
    });
    remainingToDeduct -= quantityDeducted;
  }

  return {
    ok: true,
    requestedQuantity: deductionQuantity,
    totalAvailableQuantity,
    deductions,
    stockEntries: normalizedEntries.map((entry) => ({
      ...entry,
      estimatedRemainingQuantityAfterDeduction:
        remainingQuantityById.get(entry.id) ?? entry.estimatedRemainingQuantity
    }))
  };
}

function normalizeStockEntry(entry: FifoStockEntryInput): FifoStockEntryInput {
  assertRequiredString(entry.id, "Stock entry id");
  assertRequiredString(entry.entryDate, "Stock entry date");
  assertNonNegativeInteger(entry.quantity, "Stock entry quantity");
  assertNonNegativeInteger(
    entry.estimatedRemainingQuantity,
    "Stock entry estimated remaining quantity"
  );

  if (entry.estimatedRemainingQuantity > entry.quantity) {
    throw new Error("Stock entry estimated remaining quantity cannot exceed quantity.");
  }

  return {
    id: entry.id.trim(),
    entryDate: entry.entryDate.trim(),
    quantity: entry.quantity,
    estimatedRemainingQuantity: entry.estimatedRemainingQuantity
  };
}

function toStockEntryResult(entry: FifoStockEntryInput): FifoStockEntryResult {
  return {
    ...entry,
    estimatedRemainingQuantityAfterDeduction: entry.estimatedRemainingQuantity
  };
}

function compareFifoStockEntries(left: FifoStockEntryInput, right: FifoStockEntryInput): number {
  const entryDateCompare = left.entryDate.localeCompare(right.entryDate);

  if (entryDateCompare !== 0) {
    return entryDateCompare;
  }

  return left.id.localeCompare(right.id);
}

function assertRequiredString(value: string, label: string): void {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`${label} is required.`);
  }
}

function assertPositiveInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${label} must be a positive integer.`);
  }
}

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative integer.`);
  }
}
