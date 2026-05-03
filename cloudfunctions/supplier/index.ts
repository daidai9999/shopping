import cloud from "wx-server-sdk";

import { createSupplierHandler, type CloudDatabase } from "./manage-suppliers.js";

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

export const main = createSupplierHandler({
  database: cloud.database() as unknown as CloudDatabase,
  getOpenId: () => cloud.getWXContext().OPENID
});
