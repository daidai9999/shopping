import cloud from "wx-server-sdk";

import { createUploadHandler, type CloudDatabase, type CloudStorage } from "./upload-images.js";

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

export const main = createUploadHandler({
  database: cloud.database() as unknown as CloudDatabase,
  storage: cloud as unknown as CloudStorage,
  getOpenId: () => cloud.getWXContext().OPENID
});
