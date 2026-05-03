import { describe, expect, it } from "vitest";

import {
  createUploadHandler,
  parseUploadProductImageInput,
  uploadProductImage,
  type CloudCollection,
  type CloudDatabase,
  type CloudStorage,
  type StoreMemberRecord,
  type UploadFileResult
} from "../../cloudfunctions/upload/upload-images";

type CollectionName = "storeMembers";
type MemoryDocument = Record<string, unknown> & { _id: string };

class MemoryCollection<TDocument extends object> implements CloudCollection<TDocument> {
  constructor(
    private readonly name: CollectionName,
    private readonly collections: Record<CollectionName, MemoryDocument[]>
  ) {}

  where(filter: Record<string, unknown>) {
    const matched = this.collections[this.name].filter((document) =>
      Object.entries(filter).every(([key, value]) => document[key] === value)
    );

    return {
      limit(count: number) {
        return {
          async get() {
            return {
              data: matched.slice(0, count) as unknown as TDocument[]
            };
          }
        };
      }
    };
  }
}

class MemoryDatabase implements CloudDatabase {
  readonly collections: Record<CollectionName, MemoryDocument[]>;

  constructor(initial?: Partial<Record<CollectionName, MemoryDocument[]>>) {
    this.collections = {
      storeMembers: initial?.storeMembers ?? []
    };
  }

  collection<TDocument extends object>(name: string): CloudCollection<TDocument> {
    return new MemoryCollection(name as CollectionName, this.collections);
  }
}

class MemoryStorage implements CloudStorage {
  readonly uploads: Array<{ cloudPath: string; fileContent: Uint8Array }> = [];

  async uploadFile(input: {
    cloudPath: string;
    fileContent: Uint8Array;
  }): Promise<UploadFileResult> {
    this.uploads.push(input);

    return {
      fileID: `cloud://${input.cloudPath}`
    };
  }
}

function createDatabase(initial?: Partial<Record<CollectionName, MemoryDocument[]>>) {
  return new MemoryDatabase({
    storeMembers: [
      {
        _id: "storeMembers-1",
        storeId: "stores-1",
        userId: "openid-user-a",
        openId: "openid-user-a",
        status: "active"
      } satisfies StoreMemberRecord
    ],
    ...initial
  });
}

function imageBase64(content = "image-content") {
  return Buffer.from(content).toString("base64");
}

describe("upload images", () => {
  it("uploads a product main image under the current store and product path", async () => {
    const database = createDatabase();
    const storage = new MemoryStorage();
    const compressedContent = new Uint8Array([1, 2, 3]);

    const result = await uploadProductImage(
      {
        productId: "products-1",
        usage: "product_main",
        fileName: "main.JPG",
        mimeType: "image/jpeg",
        fileContentBase64: imageBase64()
      },
      {
        database,
        storage,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T14:00:00.000Z",
        randomId: () => "image-a",
        compressImage: ({ maxWidth, quality }) => {
          expect(maxWidth).toBe(1280);
          expect(quality).toBe(80);

          return compressedContent;
        }
      }
    );

    expect(storage.uploads).toEqual([
      {
        cloudPath: "stores/stores-1/products/products-1/main/20260502T140000000-image-a.jpg",
        fileContent: Buffer.from("image-content")
      },
      {
        cloudPath:
          "stores/stores-1/products/products-1/main/compressed/20260502T140000000-image-a.jpg",
        fileContent: compressedContent
      }
    ]);
    expect(result).toEqual({
      image: {
        fileId: "cloud://stores/stores-1/products/products-1/main/20260502T140000000-image-a.jpg",
        cloudPath: "stores/stores-1/products/products-1/main/20260502T140000000-image-a.jpg",
        usage: "product_main",
        uploadedByUserId: "openid-user-a",
        uploadedAt: "2026-05-02T14:00:00.000Z",
        compressedFileId:
          "cloud://stores/stores-1/products/products-1/main/compressed/20260502T140000000-image-a.jpg",
        compressedCloudPath:
          "stores/stores-1/products/products-1/main/compressed/20260502T140000000-image-a.jpg"
      }
    });
  });

  it("uploads extra and location images to their own folders", async () => {
    const database = createDatabase();
    const extraStorage = new MemoryStorage();
    const locationStorage = new MemoryStorage();

    await uploadProductImage(
      {
        productId: "products-1",
        usage: "product_extra",
        fileName: "extra.png",
        mimeType: "image/png",
        fileContentBase64: imageBase64("extra")
      },
      {
        database,
        storage: extraStorage,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T14:00:00.000Z",
        randomId: () => "extra-a"
      }
    );

    await uploadProductImage(
      {
        productId: "products-1",
        usage: "location",
        fileName: "location.webp",
        mimeType: "image/webp",
        fileContentBase64: imageBase64("location")
      },
      {
        database,
        storage: locationStorage,
        getOpenId: () => "openid-user-a",
        now: () => "2026-05-02T14:00:00.000Z",
        randomId: () => "location-a"
      }
    );

    expect(extraStorage.uploads[0]?.cloudPath).toBe(
      "stores/stores-1/products/products-1/extra/20260502T140000000-extra-a.png"
    );
    expect(locationStorage.uploads[0]?.cloudPath).toBe(
      "stores/stores-1/products/products-1/location/20260502T140000000-location-a.webp"
    );
  });

  it("requires a current store member before uploading", async () => {
    await expect(
      uploadProductImage(
        {
          productId: "products-1",
          usage: "product_main",
          fileName: "main.jpg",
          mimeType: "image/jpeg",
          fileContentBase64: imageBase64()
        },
        {
          database: new MemoryDatabase(),
          storage: new MemoryStorage(),
          getOpenId: () => "openid-unbound"
        }
      )
    ).rejects.toThrow("Current user is not bound to a store.");
  });

  it("normalizes and validates upload input", () => {
    expect(
      parseUploadProductImageInput({
        productId: " products-1 ",
        usage: "product_main",
        fileName: "C:\\fakepath\\main.jpeg",
        mimeType: "image/jpeg",
        fileContentBase64: ` ${imageBase64()} `
      })
    ).toEqual({
      productId: "products-1",
      usage: "product_main",
      fileName: "main.jpeg",
      mimeType: "image/jpeg",
      fileContentBase64: imageBase64()
    });

    expect(() =>
      parseUploadProductImageInput({
        productId: "products-1",
        usage: "recognize_image",
        fileName: "main.jpg",
        mimeType: "image/jpeg",
        fileContentBase64: imageBase64()
      })
    ).toThrow("Image usage must be product_main, product_extra, or location.");
  });

  it("does not expose OCR or image recognition upload actions", async () => {
    const handler = createUploadHandler({
      database: createDatabase(),
      storage: new MemoryStorage(),
      getOpenId: () => "openid-user-a"
    });

    await expect(
      handler({
        action: "recognizeImage",
        productId: "products-1",
        fileName: "main.jpg",
        mimeType: "image/jpeg",
        fileContentBase64: imageBase64()
      })
    ).rejects.toThrow("Unsupported upload action.");
  });
});
