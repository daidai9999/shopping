import cloud from "wx-server-sdk";

import { createCreateStoreHandler, type CloudDatabase } from "./create-store.js";
import {
  createJoinByInviteCodeHandler,
  type CloudDatabase as JoinByInviteCodeCloudDatabase
} from "./join-by-invite-code.js";

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const createStoreHandler = createCreateStoreHandler({
  database: cloud.database() as unknown as CloudDatabase,
  getOpenId: () => cloud.getWXContext().OPENID
});

const joinByInviteCodeHandler = createJoinByInviteCodeHandler({
  database: cloud.database() as unknown as JoinByInviteCodeCloudDatabase,
  getOpenId: () => cloud.getWXContext().OPENID
});

export async function main(event: unknown) {
  if (isRecord(event) && event.action === "joinByInviteCode") {
    return joinByInviteCodeHandler(event);
  }

  return createStoreHandler(event);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
