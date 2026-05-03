# 进度记录

## 2026-05-02 - Step 1 已完成并通过验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 1：确认项目文档和约束。

已完整阅读：

- `AGENTS.md`
- `memory-bank/design-document.md`
- `memory-bank/tech-stack.md`
- `memory-bank/implementation-plan.md`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

确认的关键结论：

- P0 首选技术栈为微信原生小程序、TypeScript、CloudBase / 微信云开发、Node.js 云函数、云数据库、云存储。
- P0 不包含 OCR、AI 图片识别、相似款搜索、多端框架、自建服务器、收银、会员、售价、利润、财务、多门店、多仓库、导出和微信分享清单。
- 客户端不得直接修改库存关键数据。
- 所有库存变化必须通过云函数生成库存流水。
- FIFO 库存年龄估算在服务端实现。
- 多集合写入优先使用数据库事务；无法覆盖时必须设计幂等、补偿或回滚策略。
- “最近一次库存操作撤销”定义为当前店铺内、当前操作人的最近一次可撤销库存操作。

验证状态：

- 用户已确认 Step 1 验证通过。
- 尚未开始 Step 2。

## 2026-05-02 - Step 2 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 2：建立 memory-bank 文档入口。

已完成确认：

- `memory-bank/` 目录存在。
- `memory-bank/design-document.md` 存在且可读。
- `memory-bank/architecture.md` 存在且可读。
- `memory-bank/` 中现有项目文档保持原位，未移动文档。

验证状态：

- Step 2 的本地文件存在性检查已通过。
- 用户已确认 Step 2 验证通过。

## 2026-05-02 - Step 3 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 3：初始化工程结构。

已创建目录：

- `miniprogram/`
- `miniprogram/pages/`
- `miniprogram/components/`
- `miniprogram/services/`
- `miniprogram/utils/`
- `miniprogram/types/`
- `cloudfunctions/`
- `cloudfunctions/auth/`
- `cloudfunctions/store/`
- `cloudfunctions/product/`
- `cloudfunctions/supplier/`
- `cloudfunctions/inventory/`
- `cloudfunctions/analytics/`
- `cloudfunctions/list/`
- `cloudfunctions/upload/`
- `cloudfunctions/operation-log/`
- `shared/`
- `shared/types/`
- `shared/constants/`
- `shared/rules/`
- `shared/validators/`
- `tests/`
- `tests/inventory/`
- `tests/analytics/`
- `tests/list/`

验证状态：

- 项目根目录包含小程序、云函数、共享规则、测试和文档相关目录。
- 根目录保留 `AGENTS.md`，项目文档继续位于 `memory-bank/`。
- 未引入 Taro、uni-app、NestJS、Express、Koa、Spring Boot、PostgreSQL、MySQL。
- 暂未实现业务逻辑。
- 用户已确认 Step 3 验证通过。

## 2026-05-02 - Step 4 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 4：配置 TypeScript 工程基础。

已创建或更新：

- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `tsconfig.base.json`
- `tsconfig.miniprogram.json`
- `tsconfig.cloudfunctions.json`
- `tsconfig.shared.json`
- `eslint.config.js`
- `prettier.config.js`
- `.prettierignore`
- `shared/types/index.ts`
- `miniprogram/types/wechat-miniprogram.d.ts`
- `cloudfunctions/types/cloud-env.d.ts`

已配置命令：

- `npm run typecheck`
- `npm run lint`
- `npm run format`
- `npm run format:check`

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- 空工程状态下检查通过。
- 未生成业务页面或业务云函数。
- 用户已确认 Step 4 验证通过。

## 2026-05-02 - Step 5 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 5：建立测试基础。

已创建或更新：

- `package.json`
- `package-lock.json`
- `tsconfig.json`
- `tsconfig.tests.json`
- `tests/inventory/inventory.test.ts`
- `tests/analytics/analytics.test.ts`
- `tests/list/list.test.ts`

已配置命令：

- `npm test`

测试组织结构：

- `tests/inventory/`：库存和 FIFO 规则测试分组。
- `tests/analytics/`：排行和经营分析规则测试分组。
- `tests/list/`：进货清单、换货清单和人工覆盖规则测试分组。

验证状态：

- `npm test` 已通过，当前 3 个占位测试通过。
- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- 尚未实现业务规则。
- 用户已确认 Step 5 验证通过。

## 2026-05-02 - Step 6 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 6：定义共享领域类型。

已创建或更新：

- `shared/types/index.ts`
- `shared/types/domain.ts`

已定义共享类型：

- `Store`
- `StoreMember`
- `Supplier`
- `Product`
- `InventoryItem`
- `StockEntry`
- `StockMovement`
- `ListOverride`
- `OperationLog`
- `CustomDictionaryItem`

关键覆盖情况：

- 所有业务对象均包含或关联店铺隔离字段。
- 商品类型包含男装、女装及对应二级类型。
- 库存流水类型可表达入库、售卖出库、店主换货、顾客退货、顾客换货、库存校正和撤销。
- 类型字段覆盖产品设计文档中的 P0 数据结构核心字段。

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- `npm test` 已通过。
- 尚未定义业务枚举和状态常量模块。
- 尚未实现业务规则。
- 尚未开始 Step 7。
- 按用户要求，在用户验证 Step 6 前不进入 Step 7。

## 2026-05-02 - Step 7 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 7：定义业务枚举和状态常量。

已创建或更新：

- `shared/constants/index.ts`
- `shared/constants/domain.ts`
- `tests/shared/domain-constants.test.ts`
- `tsconfig.tests.json`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

已定义的业务常量覆盖：

- 商品删除状态：正常、已删除。
- 店铺成员状态：正常、已退出。
- 库存状态：正常、快缺货、已缺货、断码。
- 入库来源：新款入库、补货入库、顾客退货、库存校正增加。
- 库存操作类型：入库、销售出库、店主换货出库、顾客退货、顾客换货、库存校正、撤销。
- 清单类型：进货清单、换货清单。
- 清单状态：待处理、已装袋、已进货、已换货、暂不处理。
- 建议原因：爆款、缺货、断码、滞留、严重滞留。
- 供应商状态、商品分类、操作日志类型、自定义字典类型和图片用途等基础枚举。

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- `npm test` 已通过。
- 本次未开始 Step 8。
- 按用户要求，在用户验证 Step 7 前不进入 Step 8。

<!-- progress-step-8 -->

## 2026-05-02 - Step 8 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 8：定义云数据库集合清单。

已创建或更新：

- `memory-bank/database-collections.md`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

集合清单覆盖：

- `stores`
- `storeMembers`
- `suppliers`
- `products`
- `inventoryItems`
- `stockEntries`
- `stockMovements`
- `listOverrides`
- `operationLogs`
- `customDictionaries`

验证状态：

- 集合清单与 `memory-bank/tech-stack.md` 推荐集合一致。
- `products` 已明确 `storeId + skuCode` 用于店铺内款号唯一。
- 所有业务集合都明确包含或关联店铺隔离字段。
- 文档中没有要求使用关系型数据库。
- 本次未开始 Step 9。
- 按用户要求，在用户验证 Step 8 前不进入 Step 9。

<!-- progress-step-9 -->

## 2026-05-02 - Step 9 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 9：设计数据库安全边界。

已创建或更新：

- `memory-bank/database-security-boundary.md`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

安全边界覆盖：

- 明确哪些集合只允许客户端在店铺成员校验和 `storeId` 过滤下只读。
- 明确库存关键字段、入库记录、库存流水、清单关键状态和操作日志禁止客户端直写。
- 明确必须通过云函数执行的写操作。
- 明确敏感写操作包括入库、出库、店主换货出库、顾客退货、顾客换货、库存校正、撤销和清单状态修改。
- 明确多集合写入优先使用 CloudBase 数据库事务。
- 明确事务不可用时必须使用 `operationGroupId` 幂等键、失败补偿或回滚策略。

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- `npm test` 已通过。
- 本次未开始 Step 10。
- 按用户要求，在用户验证 Step 9 前不进入 Step 10。

<!-- progress-step-10 -->

## 2026-05-02 - Step 10 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 10：实现当前用户上下文能力。

已创建或更新：

- `cloudfunctions/auth/get-current-context.ts`
- `cloudfunctions/auth/index.ts`
- `cloudfunctions/types/wx-server-sdk.d.ts`
- `tests/auth/get-current-context.test.ts`
- `tsconfig.tests.json`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：

- 云函数入口通过 `wx-server-sdk` 的 `getWXContext().OPENID` 获取可信 openid。
- 核心逻辑查询 `storeMembers` 中当前 openid 的有效成员记录。
- 未加入店铺时返回 `unbound` 状态。
- 已加入店铺时返回当前店铺和成员身份。
- 返回结果不信任客户端传入的 openid、userId 或 operatorUserId。

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- `npm test` 已通过。
- 本次未开始 Step 11。
- 按用户要求，在用户验证 Step 10 前不进入 Step 11。

<!-- progress-step-11 -->

## 2026-05-02 - Step 11 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 11：实现创建店铺。

已创建或更新：

- `cloudfunctions/store/create-store.ts`
- `cloudfunctions/store/index.ts`
- `tests/store/create-store.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：

- 新用户可以通过云函数创建店铺。
- 创建店铺时自动创建首个 `storeMembers` 记录。
- 首个成员使用当前可信 `openId`，经营者身份来自校验后的输入。
- 创建后的店铺 `memberCount` 为 1。
- 创建店铺时生成 6 位邀请码，并在返回结果中提供给创建者。
- 创建店铺会写入 `operationLogs`，记录 `store` 的 `create` 行为。
- 已加入有效店铺的用户不能重复创建店铺。
- 邀请码生成时会检查已有店铺的邀请码，发生冲突时重试。

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- `npm test` 已通过，当前 6 个测试文件、13 个测试用例通过。
- 本次未开始 Step 12。
- 按用户要求，在用户验证 Step 11 前不进入 Step 12。

<!-- progress-step-12 -->

## 2026-05-02 - Step 12 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 12：实现邀请码加入店铺。

已创建或更新：

- `cloudfunctions/store/join-by-invite-code.ts`
- `cloudfunctions/store/index.ts`
- `tests/store/join-by-invite-code.test.ts`
- `memory-bank/progress.md`

实现结果：

- 第二个用户可以通过有效邀请码加入已有店铺。
- 加入店铺时使用云函数运行时可信 `openId`，不信任客户端传入的用户身份。
- 加入前会校验邀请码存在、当前用户尚未加入有效店铺、目标店铺有效成员未满 2 人。
- 加入成功后会在事务中更新店铺 `memberCount`、新增 `storeMembers` 成员记录并写入 `operationLogs`。
- 加入后的两个成员都关联同一个 `storeId`，后续当前用户上下文可解析到同一店铺。
- `cloudfunctions/store/index.ts` 已支持通过 `action: "joinByInviteCode"` 分发到加入店铺逻辑；未传该 action 时仍保持创建店铺入口行为。

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- `npm test` 已通过，当前 7 个测试文件、19 个测试用例通过。
- 本次未开始 Step 13。
- 按用户要求，在用户验证 Step 12 前不进入 Step 13。

<!-- progress-step-13 -->

## 2026-05-02 - Step 13 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 13：更新架构文档里程碑。

已创建或更新：

- `memory-bank/architecture.md`
- `memory-bank/progress.md`

架构记录覆盖：

- 已记录店铺协作里程碑，包含当前用户上下文、创建店铺、邀请码加入和成员校验的架构事实。
- 已明确店铺数据通过 `storeId` 隔离。
- 已明确 `openid` 只允许由服务端云函数运行时可信获取，客户端传入的身份字段不得作为可信身份来源。
- 已明确后续所有业务云函数必须复用成员校验，并使用当前成员的 `storeId` 作为业务数据访问边界。

验证状态：

- 已检查 `memory-bank/architecture.md` 包含店铺协作里程碑说明。
- 已检查文档明确写出店铺数据通过 `storeId` 隔离。
- 已检查文档明确写出 `openid` 只由服务端可信获取。
- 本次未开始 Step 14。
- 按用户要求，在用户验证 Step 13 前不进入 Step 14。

<!-- progress-step-14 -->

## 2026-05-02 - Step 14 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 14：实现供应商轻量字典。

已创建或更新：

- `cloudfunctions/supplier/manage-suppliers.ts`
- `cloudfunctions/supplier/index.ts`
- `tests/supplier/manage-suppliers.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：

- 已实现供应商创建、查询、修改和停用能力。
- 供应商字段仅包含 P0 所需的名称、备注、状态、创建人、创建时间、更新时间和店铺隔离字段。
- 所有供应商能力均通过可信 `openid` 查询当前有效店铺成员，再使用成员 `storeId` 作为读写边界。
- 同一家店铺内供应商名称不允许重复，创建和改名都会校验 `storeId + name`。
- 不同店铺可以使用相同供应商名称。
- 停用供应商只更新 `suppliers.status`，不删除供应商，也不修改历史商品记录。
- 查询供应商默认只返回当前店铺可用供应商，可用于后续入库页面选择供应商。
- 创建、修改和停用供应商都会写入 `operationLogs`。

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- `npm test` 已通过，当前 8 个测试文件、27 个测试用例通过。
- 本次未开始 Step 15。
- 按用户要求，在用户验证 Step 14 前不进入 Step 15。

<!-- progress-step-15 -->

## 2026-05-02 - Step 15 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 15：实现颜色和尺码字典。

已创建或更新：

- `shared/constants/domain.ts`
- `cloudfunctions/dictionary/manage-dictionaries.ts`
- `cloudfunctions/dictionary/index.ts`
- `tests/dictionary/manage-dictionaries.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：

- 已提供默认颜色和尺码预设。
- 新店铺查询字典时可以看到默认颜色和默认尺码。
- 用户可为当前店铺新增自定义颜色或尺码。
- 新增后的自定义值会在后续字典查询中返回，可供再次选择。
- 自定义字典值写入 `customDictionaries`，并包含 `storeId`、`dictionaryType`、`value`、`enabled`、`createdByUserId`、`createdAt` 和 `updatedAt`。
- 自定义值按当前成员 `storeId` 隔离，不同店铺互不影响。
- 同店同类型同值不允许重复，也不允许新增与默认预设重复的值。
- 新增自定义颜色或尺码会写入 `operationLogs`。

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- `npm test` 已通过，当前 9 个测试文件、34 个测试用例通过。
- 本次未开始 Step 16。
- 按用户要求，在用户验证 Step 15 前不进入 Step 16。

<!-- progress-step-16 -->

## 2026-05-02 - Step 16 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 16：实现图片上传基础能力。

已创建或更新：

- `cloudfunctions/upload/upload-images.ts`
- `cloudfunctions/upload/index.ts`
- `cloudfunctions/types/wx-server-sdk.d.ts`
- `shared/types/domain.ts`
- `tests/upload/upload-images.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：

- 已实现商品主图、补充图片、位置图片的统一上传能力。
- 上传前会通过可信 `openid` 查询当前有效店铺成员，未加入店铺的用户不能上传。
- 图片云存储路径按 `stores/{storeId}/products/{productId}/{main|extra|location}/` 组织。
- 上传原图后会自动生成一份默认展示用压缩版本，并返回 `compressedFileId` 和 `compressedCloudPath`。
- 返回结果包含可保存到商品字段的图片文件标识、云路径、用途、上传人、上传时间和压缩图元信息。
- `shared/types/domain.ts` 的 `CloudImageRef` 已补充压缩图和缩略图云路径元信息字段。
- 上传接口只支持拍照/上传图片场景，没有 OCR、AI 图片识别或相似款搜索 action。

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- `npm test` 已通过，当前 10 个测试文件、39 个测试用例通过。
- 本次未开始 Step 17。
- 按用户要求，在用户验证 Step 16 前不进入 Step 17。

<!-- progress-step-17 -->

## 2026-05-02 - Step 17 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 17：实现新款商品建档。

已创建或更新：

- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`
- `tests/product/create-product.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：

- 已实现新款商品创建云函数核心逻辑和微信云函数入口。
- 新建前通过可信 `openid` 查询当前有效店铺成员，未加入店铺的用户不能创建商品。
- 已校验商品主图、款号、一级类型、二级类型、尺码、数量、进价和供应商等必填字段。
- 颜色、商品描述、补充图片、存放位置文字和位置图片为可选字段。
- 同店 `storeId + skuCode` 重复时拒绝新建，并提示走已有款补货；不同店铺可使用相同款号。
- 供应商必须属于当前店铺且处于可用状态。
- 成功创建后在事务中生成 `products`、`inventoryItems`、`stockEntries`、`stockMovements` 和 `operationLogs`。
- 入库记录来源为 `new_product_stock_in`，库存流水类型为 `stock_in`，库存流水不计入销量但影响库存年龄估算。

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- `npm test` 已通过，当前 11 个测试文件、47 个测试用例通过。
- 本次未开始 Step 18。
- 按用户要求，在用户验证 Step 17 前不进入 Step 18。

<!-- progress-step-18 -->

## 2026-05-02 - Step 18 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 18：实现已有款补货。

已创建或更新：

- `cloudfunctions/product/create-product.ts`
- `tests/product/create-product.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：

- 已在商品云函数中新增 `restockExistingProduct` action。
- 补货前通过可信 `openid` 查询当前有效店铺成员，未加入店铺的用户不能补货。
- 目标商品必须属于当前店铺且未删除。
- 补货可沿用商品原供应商和原进价，也可为本次补货传入当前店铺可用供应商和补货进价。
- 对已有颜色尺码会累加 `inventoryItems.currentStock` 和 `totalInboundCount`，不改变累计销量和累计店主换货数量。
- 对新颜色尺码会创建新的 `inventoryItems`。
- 每个补货项都会生成来源为 `restock` 的 `stockEntries`。
- 每个补货项都会生成类型为 `stock_in` 的 `stockMovements`，不计入销量但参与库存年龄估算。
- 补货成功后写入 `operationLogs`，摘要为 `restock_existing_product`。

验证状态：

- `npm run typecheck` 已通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- `npm test` 已通过，当前 11 个测试文件、54 个测试用例通过。
- 本次未开始 Step 19。
- 按用户要求，在用户验证 Step 18 前不进入 Step 19。

<!-- progress-step-19 -->

## 2026-05-02 - Step 19 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 19：实现商品列表和详情查询。

已创建或更新：

- `cloudfunctions/product/create-product.ts`
- `tests/product/product-queries.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：

- 商品云函数新增 `listProducts` action，用于查询当前店铺商品列表。
- 商品云函数新增 `getProductDetail` action，用于查询当前店铺指定商品详情。
- 查询入口继续使用可信 `openid` 获取当前有效店铺成员，并使用成员 `storeId` 作为读取边界。
- 商品列表默认只返回 `deletionStatus: "active"` 的商品，已删除商品默认不展示。
- 商品列表支持款号、描述、一级类型、二级类型、颜色、尺码、供应商、库存状态、滞留状态和断码状态筛选。
- 商品列表返回商品主图、款号、类型、总库存、进价、供应商名称、位置状态和库存状态集合。
- 商品详情返回商品基础信息、主图、补充图、进价、供应商名称、位置文字、位置图片、全部颜色尺码库存明细、销量摘要、库存年龄摘要和操作日志摘要。
- 库存年龄摘要基于仍有估算剩余数量的 `stockEntries` 计算，保持“估算、仅供参考”边界。
- 本次未实现商品信息修改、位置修改或库存字段覆盖；Step 20 尚未开始。

验证状态：

- `npm run typecheck` 已通过。
- `npm test` 已通过，当前 12 个测试文件、58 个测试用例通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- 本次未开始 Step 20。
- 按用户要求，在用户验证 Step 19 前不进入 Step 20。
<!-- progress-step-20 -->

## 2026-05-03 - Step 20 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 20：实现商品信息和位置修改。

已创建或更新：
- `cloudfunctions/product/create-product.ts`
- `tests/product/product-queries.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：
- 商品云函数新增 `updateProductInfoAndLocation` action。
- 商品描述可以修改。
- 商品一级/二级类型可以一起修改，并继续校验类型匹配关系。
- 存放位置文字可以修改。
- 存放位置图片可以修改。
- 商品主图、补充图片、供应商和进价也通过白名单方式支持修改；供应商变更会校验当前店铺可用供应商。
- 修改成功后写入 `operationLogs`，摘要为 `update_product_info_and_location`，并可通过商品详情查询到。
- 商品修改接口显式拒绝 `currentStock`、`totalInboundCount`、`totalSoldCount`、`totalOwnerExchangeCount`、`stockStatus`、`inventoryItems`、`stockItems`、`stockEntries`、`stockMovements` 等库存字段。
- 商品修改不会写入 `inventoryItems`、`stockEntries` 或 `stockMovements`，当前库存不能通过该接口改变。

验证状态：
- `npm run typecheck` 已通过。
- `npm test` 已通过，当前 12 个测试文件、60 个测试用例通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- 本次未开始 Step 21。
- 按照用户要求，在用户验证 Step 20 前不进入 Step 21。
<!-- progress-step-21 -->

## 2026-05-03 - Step 21 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 21：实现 FIFO 纯规则。

已创建或更新：
- `shared/rules/fifo.ts`
- `shared/rules/index.ts`
- `tests/inventory/inventory.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：
- 新增 `deductStockEntriesByFifo` 纯函数。
- 输入为某个库存明细对应的入库记录列表和本次扣减数量。
- 输出包含每条入库记录扣减后的估算剩余数量。
- 多条入库记录按最早 `entryDate` 优先扣减，同一时间按记录 id 稳定排序。
- 扣减结果保留原输入列表顺序，并额外返回实际扣减明细 `deductions`。
- 扣减数量大于可用库存时返回 `ok: false` 和 `insufficient_stock`，不产生部分扣减。
- 规则不访问数据库，不依赖云函数上下文，不写入任何集合。

验证状态：
- `npm run typecheck` 已通过。
- `npm test` 已通过，当前 12 个测试文件、64 个测试用例通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- 本次未开始 Step 22。
- 按照用户要求，在用户验证 Step 21 前不进入 Step 22。
<!-- progress-step-22 -->

## 2026-05-03 - Step 22 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 22：实现销售出库云函数。

已创建或更新：
- `cloudfunctions/product/create-product.ts`
- `shared/rules/index.ts`
- `tsconfig.cloudfunctions.json`
- `tests/inventory/sell-out.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：
- 商品云函数新增 `sellOutInventoryItem` action。
- 销售出库前会通过可信 `openid` 查询当前有效店铺成员，未加入店铺的用户不能出库。
- 目标商品必须属于当前店铺且未删除。
- 目标库存明细必须属于当前店铺和目标商品。
- 出库数量必须为正整数，且不能超过当前库存。
- 出库在数据库事务中执行 FIFO 扣减，更新 `stockEntries.estimatedRemainingQuantity`。
- 成功出库会更新 `inventoryItems.currentStock`、`totalSoldCount`、`lastSoldAt`、`stockStatus` 和 `updatedAt`。
- 成功出库会写入 `stockMovements`，类型为 `sell_out`，数量变化为负数，并计入销量和库存年龄估算。
- 成功出库会写入 `operationLogs`，动作为 `stock_out`，摘要为 `sell_out_inventory_item`。
- 商品详情的累计销量、最近 14 天/30 天销量和 FIFO 估算剩余库存可反映销售出库结果。
- 若库存流水写入失败，事务会回滚库存明细和入库记录，避免半完成状态。

验证状态：
- `npm run typecheck` 已通过。
- `npm test` 已通过，当前 13 个测试文件、69 个测试用例通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- 本次未开始 Step 23。
- 按照用户要求，在用户验证 Step 22 前不进入 Step 23。
<!-- progress-step-23 -->

## 2026-05-03 - Step 23 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 23：实现店主换货出库云函数。

已创建或更新：
- `cloudfunctions/product/create-product.ts`
- `tests/inventory/owner-exchange-out.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：
- 商品云函数新增 `ownerExchangeOutInventoryItem` action。
- 店主换货出库前会通过可信 `openid` 查询当前有效店铺成员，未加入店铺的用户不能出库。
- 目标商品必须属于当前店铺且未删除。
- 目标库存明细必须属于当前店铺和目标商品。
- 出库数量必须为正整数，且不能超过当前库存。
- 出库在数据库事务中执行 FIFO 扣减，更新 `stockEntries.estimatedRemainingQuantity`。
- 成功出库会更新 `inventoryItems.currentStock`、`totalOwnerExchangeCount`、`stockStatus` 和 `updatedAt`。
- 成功出库不会更新 `inventoryItems.totalSoldCount` 或 `lastSoldAt`，因此不计入累计销量和最近 14 天/30 天销量。
- 成功出库会写入 `stockMovements`，类型为 `owner_exchange_out`，数量变化为负数，不计入销量但参与库存年龄估算。
- 成功出库会写入 `operationLogs`，动作为 `stock_out`，摘要为 `owner_exchange_out_inventory_item`。
- 商品详情的销量摘要不会因店主换货出库增加，FIFO 估算剩余库存可反映店主换货出库结果。
- 若库存流水写入失败，事务会回滚库存明细和入库记录，避免半完成状态。

验证状态：
- `npm run typecheck` 已通过。
- `npx vitest run --environment node --pool threads tests/inventory/owner-exchange-out.test.ts` 已通过，新增 5 个测试用例通过。
- `npm test` 已通过，当前 14 个测试文件、74 个测试用例通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- 本次未开始 Step 24。
- 按照用户要求，在用户验证 Step 23 前不进入 Step 24。
<!-- progress-step-24 -->

## 2026-05-03 - Step 24 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 24：实现顾客退货云函数。

已创建或更新：
- `cloudfunctions/product/create-product.ts`
- `tests/inventory/customer-return.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：
- 商品云函数新增 `customerReturnInventoryItem` action。
- 顾客退货前会通过可信 `openid` 查询当前有效店铺成员，未加入店铺的用户不能退货入库。
- 目标商品必须属于当前店铺且未删除。
- 目标库存明细必须属于当前店铺和目标商品。
- 退货数量必须为正整数。
- 成功退货会更新 `inventoryItems.currentStock`、`totalInboundCount`、`stockStatus` 和 `updatedAt`。
- 成功退货会生成新的 `stockEntries`，来源为 `customer_return`，`entryDate` 为退货发生时间，`estimatedRemainingQuantity` 初始等于退货数量。
- 成功退货会写入 `stockMovements`，类型为 `customer_return`，数量变化为正数，不计入销量但参与库存年龄估算。
- 成功退货会写入 `operationLogs`，动作为 `stock_in`，摘要为 `customer_return_inventory_item`。
- 顾客退货不会更新 `inventoryItems.totalSoldCount` 或 `lastSoldAt`，不会影响最近 14 天/30 天销量。
- 顾客退货接口忽略退款金额和售价字段，P0 不记录退款金额或售价。
- 若库存流水写入失败，事务会回滚库存明细和退货入库记录，避免半完成状态。

验证状态：
- `npm run typecheck` 已通过。
- `npx vitest run --environment node --pool threads tests/inventory/customer-return.test.ts` 已通过，新增 5 个测试用例通过。
- `npm test` 已通过，当前 15 个测试文件、79 个测试用例通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- 本次未开始 Step 25。
- 按照用户要求，在用户验证 Step 24 前不进入 Step 25。
<!-- progress-step-25 -->

## 2026-05-03 - Step 25 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 25：实现顾客换货云函数。

已创建或更新：
- `cloudfunctions/product/create-product.ts`
- `tests/inventory/customer-exchange.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：
- 商品云函数新增 `customerExchangeInventoryItem` action。
- 顾客换货前会通过可信 `openid` 查询当前有效店铺成员，未加入店铺的用户不能换货。
- 退回商品和换出商品都必须属于当前店铺且未删除。
- 退回库存明细和换出库存明细都必须属于当前店铺和各自商品。
- 退回数量和换出数量必须为正整数，换出数量不能超过当前库存。
- 换出商品在数据库事务中执行 FIFO 扣减，更新 `stockEntries.estimatedRemainingQuantity`。
- 退回商品库存增加，并生成来源为 `customer_return` 的退货入库记录，退回库存年龄从换货当天开始估算。
- 换出商品库存减少，但不会增加 `totalSoldCount`、不会更新 `lastSoldAt`，也不会增加 `totalOwnerExchangeCount`。
- 成功换货会写入两条 `stockMovements`，类型均为 `customer_exchange`，退回侧为正数，换出侧为负数，并使用同一个 `operationGroupId`。
- 顾客换货流水 `affectsSales` 为 `false`，因此不计入累计销量和最近 14 天/30 天销量。
- 顾客换货不写入 `owner_exchange_out` 流水，因此不会被后续店主/批发市场换货清单候选误用。
- 成功换货会写入 `operationLogs`，动作为 `stock_out`，摘要为 `customer_exchange_inventory_item`。
- 若库存流水写入失败，事务会回滚退回侧库存、换出侧库存、FIFO 入库记录和退货入库记录，避免半完成状态。

验证状态：
- `npm run typecheck` 已通过。
- `npm test -- tests/inventory/customer-exchange.test.ts` 已通过，新增 5 个测试用例通过。
- `npm test` 已通过，当前 16 个测试文件、84 个测试用例通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- 本次未开始 Step 26。
- 按照用户要求，在用户验证 Step 25 前不进入 Step 26。
<!-- progress-step-26 -->

## 2026-05-03 - Step 26 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 26：实现库存校正云函数。

已创建或更新：
- `cloudfunctions/product/create-product.ts`
- `tests/inventory/stock-adjustment.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：
- 商品云函数新增 `adjustInventoryStock` action。
- 库存校正前会通过可信 `openid` 查询当前有效店铺成员，未加入店铺的用户不能校正库存。
- 目标商品必须属于当前店铺且未删除。
- 目标库存明细必须属于当前店铺和目标商品。
- 实际库存 `actualStock` 必须为非负整数，且必须与当前库存不同。
- 校正原因 `reason` 必填，并写入库存流水。
- 实际库存小于系统库存时，差额作为负向校正，在数据库事务中执行 FIFO 扣减并更新 `stockEntries.estimatedRemainingQuantity`。
- 实际库存大于系统库存时，差额作为正向校正，生成来源为 `stock_adjustment_increase` 的校正入库记录。
- 成功校正会更新 `inventoryItems.currentStock`、`stockStatus` 和 `updatedAt`；校正增加时同步增加 `totalInboundCount`。
- 库存校正不会更新 `totalSoldCount`、`lastSoldAt` 或 `totalOwnerExchangeCount`，因此不计入累计销量和最近 14 天/30 天销量。
- 成功校正会写入 `stockMovements`，类型为 `stock_adjustment`，数量变化为正数或负数，不计入销量但参与库存年龄估算。
- 成功校正会写入 `operationLogs`，动作为 `adjust`，摘要为 `adjust_inventory_stock`。
- 若库存流水写入失败，事务会回滚库存明细、FIFO 入库记录和校正入库记录，避免半完成状态。

验证状态：
- `npm run typecheck` 已通过。
- `npm test -- tests/inventory/stock-adjustment.test.ts` 已通过，新增 6 个测试用例通过。
- `npm test` 已通过，当前 17 个测试文件、90 个测试用例通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- 本次未开始 Step 27。
- 按照用户要求，在用户验证 Step 26 前不进入 Step 27。
<!-- progress-step-27 -->

## 2026-05-03 - Step 27 已完成，等待用户验证

本次完成 `memory-bank/implementation-plan.md` 中的 Step 27：实现最近一次库存操作撤销云函数。

已创建或更新：
- `cloudfunctions/product/create-product.ts`
- `tests/inventory/undo-last-operation.test.ts`
- `memory-bank/architecture.md`
- `memory-bank/progress.md`

实现结果：
- 商品云函数新增 `undoLastInventoryOperation` action。
- 撤销前会通过可信 `openid` 查询当前有效店铺成员，未加入店铺的用户不能撤销。
- “最近一次”按当前店铺内、当前操作人的最近一条仍为 `normal` 的可撤销库存流水判断。
- 只支持撤销售卖出库、店主换货出库、顾客退货、顾客换货和库存校正。
- 顾客换货按同一个 `operationGroupId` 整组撤销，避免只撤销退回侧或换出侧。
- 原库存流水会标记为 `undoStatus: "undone"`，已撤销操作不能重复撤销。
- 撤销会写入类型为 `undo` 的反向库存流水，并用 `relatedMovementId` 关联原流水。
- 撤销后按未撤销账本重算受影响库存明细的当前库存、累计销量、累计店主换货数、最近售卖时间、库存状态和 FIFO 入库记录估算剩余数量。
- 撤销会写入 `operationLogs`，动作为 `undo`，摘要为 `undo_last_inventory_operation`。
- A 用户不能撤销 B 用户的最近一次库存操作。
- 撤销的原流水标记、反向流水、库存重算和操作日志写入均在数据库事务中执行。

验证状态：
- `npm run typecheck` 已通过。
- `npm test -- tests/inventory/undo-last-operation.test.ts` 已通过，新增 8 个测试用例通过。
- `npm test` 已通过，当前 18 个测试文件、98 个测试用例通过。
- `npm run lint` 已通过。
- `npm run format:check` 已通过。
- 本次未开始 Step 28。
- 按照用户要求，在用户验证 Step 27 前不进入 Step 28。
