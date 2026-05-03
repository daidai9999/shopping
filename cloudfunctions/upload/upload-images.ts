export interface QueryResult<TDocument> {
  data: TDocument[];
}

export interface CollectionQuery<TDocument> {
  limit(count: number): {
    get(): Promise<QueryResult<TDocument>>;
  };
}

export interface CloudCollection<TDocument extends object> {
  where(filter: Record<string, unknown>): CollectionQuery<TDocument>;
}

export interface CloudDatabase {
  collection<TDocument extends object>(name: string): CloudCollection<TDocument>;
}

export interface UploadFileResult {
  fileID?: string;
  fileId?: string;
}

export interface CloudStorage {
  uploadFile(input: { cloudPath: string; fileContent: Uint8Array }): Promise<UploadFileResult>;
}

export interface ImageCompressor {
  compress(input: {
    fileContent: Uint8Array;
    mimeType: ImageMimeType;
    maxWidth: number;
    quality: number;
  }): Promise<Uint8Array> | Uint8Array;
}

export type ImageUsage = "product_main" | "product_extra" | "location";
export type ImageMimeType = "image/jpeg" | "image/png" | "image/webp";

export interface StoreMemberRecord {
  _id: string;
  storeId: string;
  userId: string;
  openId: string;
  status: "active";
}

export interface UploadImageDependencies {
  database: CloudDatabase;
  storage: CloudStorage;
  getOpenId(): Promise<string> | string;
  compressImage?: ImageCompressor["compress"];
  now?: () => string;
  randomId?: () => string;
}

export interface UploadProductImageInput {
  productId: string;
  usage: ImageUsage;
  fileName: string;
  mimeType: ImageMimeType;
  fileContentBase64: string;
}

export interface CloudImageRefResult {
  fileId: string;
  cloudPath: string;
  usage: ImageUsage;
  uploadedByUserId: string;
  uploadedAt: string;
  compressedFileId: string;
  compressedCloudPath: string;
}

export interface UploadProductImageResult {
  image: CloudImageRefResult;
}

export class UploadImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadImageError";
  }
}

const IMAGE_USAGE = {
  PRODUCT_MAIN: "product_main",
  PRODUCT_EXTRA: "product_extra",
  LOCATION: "location"
} as const;

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const COMPRESSED_IMAGE_MAX_WIDTH = 1280;
const COMPRESSED_IMAGE_QUALITY = 80;

export async function uploadProductImage(
  input: UploadProductImageInput,
  dependencies: UploadImageDependencies
): Promise<UploadProductImageResult> {
  const normalizedInput = normalizeUploadProductImageInput(input);
  const context = await getCurrentMemberContext(dependencies);
  const timestamp = getTimestamp(dependencies);
  const randomId = getRandomId(dependencies);
  const originalContent = decodeImageContent(normalizedInput.fileContentBase64);
  const originalCloudPath = buildImageCloudPath({
    storeId: context.member.storeId,
    productId: normalizedInput.productId,
    usage: normalizedInput.usage,
    fileName: normalizedInput.fileName,
    timestamp,
    randomId,
    variant: "original"
  });
  const compressedCloudPath = buildImageCloudPath({
    storeId: context.member.storeId,
    productId: normalizedInput.productId,
    usage: normalizedInput.usage,
    fileName: normalizedInput.fileName,
    timestamp,
    randomId,
    variant: "compressed"
  });

  const originalUpload = await dependencies.storage.uploadFile({
    cloudPath: originalCloudPath,
    fileContent: originalContent
  });
  const fileId = readUploadFileId(originalUpload, "original image");
  const compressedContent = await compressImageForDisplay(
    originalContent,
    normalizedInput.mimeType,
    dependencies
  );
  const compressedUpload = await dependencies.storage.uploadFile({
    cloudPath: compressedCloudPath,
    fileContent: compressedContent
  });
  const compressedFileId = readUploadFileId(compressedUpload, "compressed image");

  return {
    image: {
      fileId,
      cloudPath: originalCloudPath,
      usage: normalizedInput.usage,
      uploadedByUserId: context.member.userId,
      uploadedAt: timestamp,
      compressedFileId,
      compressedCloudPath
    }
  };
}

export function createUploadHandler(dependencies: UploadImageDependencies) {
  return async function uploadHandler(event: unknown) {
    if (!isRecord(event)) {
      throw new UploadImageError("Upload input must be an object.");
    }

    switch (event.action) {
      case "uploadProductImage":
        return uploadProductImage(parseUploadProductImageInput(event), dependencies);
      default:
        throw new UploadImageError("Unsupported upload action.");
    }
  };
}

export function parseUploadProductImageInput(event: unknown): UploadProductImageInput {
  if (!isRecord(event)) {
    throw new UploadImageError("Upload product image input must be an object.");
  }

  return normalizeUploadProductImageInput({
    productId: event.productId,
    usage: event.usage,
    fileName: event.fileName,
    mimeType: event.mimeType,
    fileContentBase64: event.fileContentBase64
  });
}

async function getCurrentMemberContext(dependencies: UploadImageDependencies): Promise<{
  openId: string;
  member: StoreMemberRecord;
}> {
  const openId = await dependencies.getOpenId();

  if (!openId) {
    throw new UploadImageError("Missing trusted openid from cloud function runtime.");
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
    throw new UploadImageError("Current user is not bound to a store.");
  }

  return {
    openId,
    member
  };
}

function normalizeUploadProductImageInput(input: {
  productId: unknown;
  usage: unknown;
  fileName: unknown;
  mimeType: unknown;
  fileContentBase64: unknown;
}): UploadProductImageInput {
  return {
    productId: normalizePathPart(input.productId, "Product id"),
    usage: normalizeImageUsage(input.usage),
    fileName: normalizeFileName(input.fileName),
    mimeType: normalizeMimeType(input.mimeType),
    fileContentBase64: normalizeBase64Content(input.fileContentBase64)
  };
}

function normalizeImageUsage(value: unknown): ImageUsage {
  if (value === IMAGE_USAGE.PRODUCT_MAIN) {
    return IMAGE_USAGE.PRODUCT_MAIN;
  }

  if (value === IMAGE_USAGE.PRODUCT_EXTRA) {
    return IMAGE_USAGE.PRODUCT_EXTRA;
  }

  if (value === IMAGE_USAGE.LOCATION) {
    return IMAGE_USAGE.LOCATION;
  }

  throw new UploadImageError("Image usage must be product_main, product_extra, or location.");
}

function normalizeMimeType(value: unknown): ImageMimeType {
  if (value === "image/jpeg" || value === "image/png" || value === "image/webp") {
    return value;
  }

  throw new UploadImageError("Image mime type must be image/jpeg, image/png, or image/webp.");
}

function normalizeFileName(value: unknown): string {
  if (typeof value !== "string") {
    throw new UploadImageError("Image file name is required.");
  }

  const fileName = value.trim().replaceAll("\\", "/").split("/").at(-1) ?? "";

  if (!fileName) {
    throw new UploadImageError("Image file name is required.");
  }

  if (!/\.(jpg|jpeg|png|webp)$/i.test(fileName)) {
    throw new UploadImageError("Image file name must end with jpg, jpeg, png, or webp.");
  }

  return fileName;
}

function normalizePathPart(value: unknown, label: string): string {
  if (typeof value !== "string") {
    throw new UploadImageError(`${label} is required.`);
  }

  const normalized = value.trim();

  if (!normalized) {
    throw new UploadImageError(`${label} is required.`);
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(normalized)) {
    throw new UploadImageError(
      `${label} can only contain letters, numbers, underscores, or hyphens.`
    );
  }

  return normalized;
}

function normalizeBase64Content(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new UploadImageError("Image content is required.");
  }

  return value.trim();
}

function decodeImageContent(fileContentBase64: string): Uint8Array {
  const content = Buffer.from(fileContentBase64, "base64");

  if (content.byteLength === 0) {
    throw new UploadImageError("Image content is required.");
  }

  if (content.byteLength > MAX_IMAGE_BYTES) {
    throw new UploadImageError("Image content exceeds the 10MB limit.");
  }

  return content;
}

async function compressImageForDisplay(
  fileContent: Uint8Array,
  mimeType: ImageMimeType,
  dependencies: UploadImageDependencies
): Promise<Uint8Array> {
  const compress =
    dependencies.compressImage ??
    ((input: { fileContent: Uint8Array }) => {
      return input.fileContent;
    });

  return compress({
    fileContent,
    mimeType,
    maxWidth: COMPRESSED_IMAGE_MAX_WIDTH,
    quality: COMPRESSED_IMAGE_QUALITY
  });
}

function buildImageCloudPath(input: {
  storeId: string;
  productId: string;
  usage: ImageUsage;
  fileName: string;
  timestamp: string;
  randomId: string;
  variant: "original" | "compressed";
}): string {
  const usagePath = getUsagePath(input.usage);
  const extension = getFileExtension(input.fileName);
  const compactTimestamp = input.timestamp.replaceAll(/[-:.Z]/g, "");
  const fileName = `${compactTimestamp}-${input.randomId}.${extension}`;

  if (input.variant === "compressed") {
    return `stores/${input.storeId}/products/${input.productId}/${usagePath}/compressed/${fileName}`;
  }

  return `stores/${input.storeId}/products/${input.productId}/${usagePath}/${fileName}`;
}

function getUsagePath(usage: ImageUsage): "main" | "extra" | "location" {
  switch (usage) {
    case IMAGE_USAGE.PRODUCT_MAIN:
      return "main";
    case IMAGE_USAGE.PRODUCT_EXTRA:
      return "extra";
    case IMAGE_USAGE.LOCATION:
      return "location";
  }
}

function getFileExtension(fileName: string): "jpg" | "png" | "webp" {
  const extension = fileName.split(".").at(-1)?.toLowerCase();

  if (extension === "jpeg") {
    return "jpg";
  }

  if (extension === "png" || extension === "webp") {
    return extension;
  }

  return "jpg";
}

function readUploadFileId(result: UploadFileResult, label: string): string {
  const fileId = result.fileID ?? result.fileId;

  if (!fileId) {
    throw new UploadImageError(`Missing ${label} file id.`);
  }

  return fileId;
}

function getTimestamp(dependencies: UploadImageDependencies): string {
  const now = dependencies.now ?? (() => new Date().toISOString());

  return now();
}

function getRandomId(dependencies: UploadImageDependencies): string {
  const randomId =
    dependencies.randomId ??
    (() => {
      return Math.random().toString(36).slice(2, 10);
    });

  return normalizePathPart(randomId(), "Generated image id");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
