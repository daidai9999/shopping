import cloud from "wx-server-sdk";

import { createGetCurrentContextHandler, type CloudDatabase } from "./get-current-context.js";

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

export const main = createGetCurrentContextHandler({
  database: cloud.database() as unknown as CloudDatabase,
  getOpenId: () => cloud.getWXContext().OPENID
});
