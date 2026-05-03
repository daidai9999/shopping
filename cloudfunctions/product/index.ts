import cloud from "wx-server-sdk";

import { createProductHandler, type CloudDatabase } from "./create-product.js";

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

export const main = createProductHandler({
  database: cloud.database() as unknown as CloudDatabase,
  getOpenId: () => cloud.getWXContext().OPENID
});
