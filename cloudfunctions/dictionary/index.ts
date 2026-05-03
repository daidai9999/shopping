import cloud from "wx-server-sdk";

import { createDictionaryHandler, type CloudDatabase } from "./manage-dictionaries.js";

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

export const main = createDictionaryHandler({
  database: cloud.database() as unknown as CloudDatabase,
  getOpenId: () => cloud.getWXContext().OPENID
});
