# 架构记录

## 当前阶段

当前项目处于实施计划 Step 18 完成后的等待验证状态。已完成工程与文档基础、共享领域类型、业务枚举/状态常量、云数据库集合清单、数据库安全边界、当前用户上下文、创建店铺、邀请码加入店铺、供应商轻量字典、颜色和尺码字典、图片上传基础能力、新款商品建档能力、已有款补货能力。尚未开始 Step 19，因此尚未实现商品列表和详情查询。

本文件用于记录后续实现过程中的架构洞察、关键决策和里程碑结果。每完成一个重大功能或里程碑后，都应更新本文件。

## 文件与目录职责

### 根目录

#### `AGENTS.md`

项目级协作规则文件。

作用：

- 说明当前项目背景。
- 记录文档入口。
- 规定文件删除限制。
- 规定写代码前必须阅读的 memory-bank 文档。
- 规定重大功能或里程碑完成后必须更新本文件。

### `memory-bank/`

项目长期记忆目录。所有产品、技术、实施、架构和进度文档都集中放在这里，供后续 AI 开发者持续接力。

#### `memory-bank/design-document.md`

产品设计文档。

作用：

- 定义盘货通 P0 的产品目标、用户角色、业务概念、页面结构、数据规则和验收标准。
- 明确 P0 只做微信小程序、图片浏览式找货、库存流水、爆款/滞留/缺货/断码、进货/换货清单、市场模式和双人协作。
- 明确 P0 不做 OCR、AI 图片识别、相似款搜索、收银、会员、售价、利润、财务、多门店、多仓库等能力。

#### `memory-bank/tech-stack.md`

技术栈推荐文档。

作用：

- 规定 P0 首选技术栈：微信原生小程序、TypeScript、CloudBase / 微信云开发、Node.js 云函数、云数据库、云存储。
- 明确不推荐 P0 使用 Taro / uni-app、自建服务器、PostgreSQL / MySQL、AI / OCR / 向量检索。
- 说明小程序端、云函数层、云数据库、云存储、权限、安全、日志、测试和部署的推荐边界。

#### `memory-bank/implementation-plan.md`

实施计划。

作用：

- 为 AI 开发者提供分步骤实施指令。
- 每一步都包含验证要求。
- 明确实施顺序：最终必须形成真实可运行的微信小程序工程，但允许先完成共享规则和云函数核心，再做小程序页面。
- 当前已完成 Step 6，等待用户验证后再开始 Step 7。

#### `memory-bank/progress.md`

进度记录。

作用：

- 记录每次已完成的实施步骤、验证状态和关键结论。
- 帮助后续开发者快速知道当前进度，不必从聊天记录中恢复上下文。

#### `memory-bank/architecture.md`

架构记录，也就是本文件。

作用：

- 记录当前真实架构状态。
- 解释文件和目录职责。
- 在后续里程碑完成后补充架构洞察，例如工程结构、数据流、云函数边界、库存一致性策略、事务或补偿策略、测试组织方式。

### `miniprogram/`

微信原生小程序目录。

当前仅建立目录骨架：

- `pages/`
- `components/`
- `services/`
- `utils/`
- `types/`

尚未创建页面、组件、服务封装或小程序入口文件。

当前 TypeScript 配置入口：

- `tsconfig.miniprogram.json`
- 参与根级 `npm run typecheck`

### `cloudfunctions/`

CloudBase / 微信云开发云函数目录。

当前按推荐边界建立分组目录：

- `auth/`
- `store/`
- `product/`
- `supplier/`
- `dictionary/`
- `inventory/`
- `analytics/`
- `list/`
- `upload/`
- `operation-log/`

已实现鉴权与店铺协作相关云函数核心逻辑：

- `cloudfunctions/auth/get-current-context.ts`
- `cloudfunctions/auth/index.ts`
- `cloudfunctions/store/create-store.ts`
- `cloudfunctions/store/join-by-invite-code.ts`
- `cloudfunctions/store/index.ts`
- `cloudfunctions/supplier/manage-suppliers.ts`
- `cloudfunctions/supplier/index.ts`
- `cloudfunctions/dictionary/manage-dictionaries.ts`
- `cloudfunctions/dictionary/index.ts`
- `cloudfunctions/upload/upload-images.ts`
- `cloudfunctions/upload/index.ts`
- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`

其中 `auth` 模块负责从可信微信云函数上下文解析当前用户和店铺成员关系；`store` 模块负责创建店铺和通过邀请码加入店铺；`supplier` 模块负责供应商创建、查询、修改和停用；`dictionary` 模块负责颜色和尺码默认预设查询及店铺自定义值新增；`upload` 模块负责商品主图、补充图片和位置图片上传，并返回可保存到商品字段的图片引用；`product` 模块当前负责新款商品建档、首次入库写入和已有款补货。其他业务分组目录尚未实现云函数。

当前 TypeScript 配置入口：

- `tsconfig.cloudfunctions.json`
- 参与根级 `npm run typecheck`

### `shared/`

前后端共享模块目录。

当前仅建立目录骨架：

- `types/`
- `constants/`
- `rules/`
- `validators/`

后续用于放置共享领域类型、业务枚举、纯规则和校验逻辑。

当前 TypeScript 配置入口：

- `tsconfig.shared.json`
- 参与根级 `npm run typecheck`

当前共享领域类型入口：

- `shared/types/index.ts`
- `shared/types/domain.ts`

`domain.ts` 已覆盖：

- 店铺 `Store`
- 店铺成员 `StoreMember`
- 供应商 `Supplier`
- 商品 `Product`
- 库存明细 `InventoryItem`
- 入库记录 `StockEntry`
- 库存流水 `StockMovement`
- 清单覆盖 `ListOverride`
- 操作日志 `OperationLog`
- 自定义字典项 `CustomDictionaryItem`

所有业务数据类型均包含或关联店铺隔离字段。商品类型已表达男装/女装及对应二级类型；库存流水类型可表达入库、售卖出库、店主换货、顾客退货、顾客换货、库存校正和撤销。

### `tests/`

业务规则测试目录。

当前仅建立目录骨架：

- `inventory/`
- `analytics/`
- `list/`

已引入 Vitest，并建立三组占位测试：

- `tests/inventory/inventory.test.ts`
- `tests/analytics/analytics.test.ts`
- `tests/list/list.test.ts`

当前测试入口：

```text
npm test
```

Vitest 使用线程池运行：

```text
vitest run --environment node --pool threads
```

原因：当前 Windows 沙箱环境不允许 Vitest 默认的 fork worker 启动子进程，线程池可以正常运行测试。

## 工程工具链

### TypeScript

根级类型检查入口为：

```text
npm run typecheck
```

配置文件：

- `tsconfig.json`
- `tsconfig.base.json`
- `tsconfig.miniprogram.json`
- `tsconfig.cloudfunctions.json`
- `tsconfig.shared.json`

当前 TypeScript 配置只覆盖小程序端、云函数端和共享模块，不包含业务实现。

### ESLint

根级代码检查入口为：

```text
npm run lint
```

配置文件：

- `eslint.config.js`

当前使用 ESLint flat config、`@eslint/js` 和 `typescript-eslint`。

### Prettier

格式检查入口为：

```text
npm run format:check
```

格式化入口为：

```text
npm run format
```

配置文件：

- `prettier.config.js`
- `.prettierignore`

`memory-bank/` 已排除在 Prettier 扫描外，避免产品和架构文档被代码格式化工具重排。

### Vitest

业务规则测试入口为：

```text
npm test
```

测试目录按后续核心规则分组：

- `tests/inventory/`
- `tests/analytics/`
- `tests/list/`

当前测试已覆盖共享常量、当前用户上下文、创建店铺、邀请码加入店铺、供应商轻量字典、颜色和尺码字典、图片上传基础能力、新款商品建档以及已有款补货。尚未实现 FIFO、排行、清单等后续业务规则测试。

## 已确认的架构约束

- 客户端不得直接修改库存关键数据。
- 入库、出库、换货、退货、库存校正、撤销等库存变化必须通过云函数执行。
- 所有库存变化必须生成库存流水。
- FIFO 库存年龄估算必须在服务端实现。
- 多集合写入优先使用数据库事务；无法覆盖时必须设计幂等、补偿或回滚策略。
- 业务数据必须按店铺隔离。
- 用户身份来自微信登录 openid，客户端不得伪造操作人身份。
- P0 不引入 OCR、AI 图片识别、相似款搜索、多端框架或自建服务器。

## 下一步

下一步应在用户验证 Step 18 通过后，再执行 `memory-bank/implementation-plan.md` 的 Step 19：实现商品列表和详情查询。

注意：当前已完成已有款补货。按照用户要求，在用户验证测试前不得开始 Step 19。

## 2026-05-02 Step 7 架构补充

项目已完成实施计划 Step 7 并通过本地验证。当前已具备共享领域类型与业务枚举/状态常量；尚未开始 Step 8，因此尚未定义云数据库集合清单、索引或安全边界文档。

新增共享常量入口：

- `shared/constants/index.ts`
- `shared/constants/domain.ts`

`shared/constants/domain.ts` 以 Step 6 的共享类型为约束，集中导出商品删除状态、成员状态、库存状态、入库来源、库存操作类型、清单类型、清单状态、建议原因、供应商状态、商品分类、操作日志类型、自定义字典类型和图片用途等 P0 基础枚举常量。

测试补充：

- `tests/shared/domain-constants.test.ts`

测试工程 `tsconfig.tests.json` 已包含 `shared/**/*.ts`，用于允许业务规则测试直接导入共享类型和常量。

<!-- architecture-step-8 -->

## 2026-05-02 Step 8 架构补充

项目已完成云数据库集合清单设计，新增文档：

- `memory-bank/database-collections.md`

该文档定义 P0 CloudBase 云数据库集合：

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

所有业务集合均明确包含或关联 `storeId`，用于店铺级数据隔离。`products` 明确使用 `storeId + skuCode` 支撑同店款号唯一。集合清单和 `memory-bank/tech-stack.md` 保持一致，且未引入关系型数据库要求。

本步骤仅定义集合用途和关键索引；客户端读写权限、敏感写操作边界、事务和等价一致性策略留待 Step 9 设计。按用户要求，当前尚未开始 Step 9。

<!-- architecture-step-9 -->

## 2026-05-02 Step 9 架构补充

项目已完成数据库安全边界设计，新增文档：

- `memory-bank/database-security-boundary.md`

该文档明确客户端访问边界：

- 展示型数据可以在店铺成员校验和 `storeId` 过滤下只读。
- 库存关键字段、入库记录、库存流水、清单关键状态和操作日志禁止客户端直写。
- 创建店铺、加入店铺、供应商和字典写入、商品创建/删除/恢复、库存变化、清单人工操作均必须通过云函数。

敏感写操作覆盖入库、出库、店主换货出库、顾客退货、顾客换货、库存校正、撤销和清单状态修改。多集合写入场景优先使用 CloudBase 数据库事务；无法覆盖时必须使用 `operationGroupId` 幂等键、失败补偿或回滚策略，避免库存已变但流水或日志缺失。

本步骤只完成安全边界设计；尚未实现 Step 10 的当前用户上下文云函数。

<!-- architecture-step-10 -->

## 2026-05-02 Step 10 架构补充

项目已实现当前用户上下文能力，新增云函数认证模块文件：

- `cloudfunctions/auth/get-current-context.ts`
- `cloudfunctions/auth/index.ts`
- `cloudfunctions/types/wx-server-sdk.d.ts`

`get-current-context.ts` 包含可测试的核心逻辑：从可信云函数运行时获取 `openId`，查询 `storeMembers` 中的有效成员记录，再查询对应 `stores` 记录。未加入店铺的用户返回 `unbound` 状态；已加入店铺的用户返回当前店铺、成员身份、`userId` 和 `openId`。

`index.ts` 是微信云函数入口，使用 `wx-server-sdk` 的 `getWXContext().OPENID` 作为可信身份来源，不读取客户端传入的身份字段，因此客户端不能伪造操作人身份。

测试补充：

- `tests/auth/get-current-context.test.ts`

测试覆盖未绑定用户、已绑定用户和忽略客户端伪造身份三个场景。`tsconfig.tests.json` 已包含 `cloudfunctions/**/*.ts`，用于测试云函数核心逻辑。

当前尚未开始 Step 11，因此尚未实现创建店铺云函数。

<!-- architecture-step-11 -->

## 2026-05-02 Step 11 架构补充

项目已实现创建店铺能力，新增云函数店铺模块文件：

- `cloudfunctions/store/create-store.ts`
- `cloudfunctions/store/index.ts`

`create-store.ts` 包含可测试的核心逻辑：从可信云函数运行时获取 `openId`，校验当前用户尚未加入任何有效店铺，规范化店铺名称和经营者身份，然后在事务中创建 `stores`、首个 `storeMembers` 记录和 `operationLogs` 记录。

创建店铺时会自动生成 6 位邀请码，并在写入前检查邀请码是否已存在；如首次生成冲突，会重新生成。当前 P0 尚未建立独立用户表，因此创建店铺阶段暂以可信 `openId` 作为 `userId` 写入首个店铺成员和操作日志。

`index.ts` 是微信云函数入口，继续使用 `wx-server-sdk` 的 `getWXContext().OPENID` 作为可信身份来源，不读取客户端传入的身份字段。

测试补充：

- `tests/store/create-store.test.ts`

测试覆盖新用户创建店铺、首个成员数量为 1、创建者可获得邀请码、已加入店铺用户不可重复创建、邀请码冲突重试、操作日志记录和输入校验。

当前尚未开始 Step 12，因此尚未实现邀请码加入店铺。

<!-- architecture-step-13 -->

## 2026-05-02 Step 13 店铺协作里程碑

项目已完成实施计划 Step 10 至 Step 13，店铺协作阶段具备以下架构事实：

- `cloudfunctions/auth/get-current-context.ts` 提供当前用户上下文能力，服务端通过 `wx-server-sdk` 的 `getWXContext().OPENID` 获取可信 `openid`。
- `cloudfunctions/store/create-store.ts` 支持新用户创建店铺，在事务中写入 `stores`、首个 `storeMembers` 和 `operationLogs`。
- `cloudfunctions/store/join-by-invite-code.ts` 支持第二个用户通过邀请码加入店铺，在事务中更新 `stores.memberCount`、写入 `storeMembers` 和 `operationLogs`。
- `cloudfunctions/store/index.ts` 作为店铺云函数入口，默认保留创建店铺行为，并通过 `action: "joinByInviteCode"` 分发邀请码加入能力。
- 店铺成员上限在加入店铺时校验为 2 人；已加入有效店铺的用户不能再次创建店铺或输入其他邀请码加入店铺。

店铺数据通过 `storeId` 隔离。`storeMembers` 将可信 `openid` 与 `storeId` 绑定，后续商品、供应商、库存、流水、清单和操作日志等业务数据必须以 `storeId` 作为访问和写入边界。

`openid` 只允许由服务端云函数运行时可信获取，客户端传入的 `openId`、`userId` 或 `operatorUserId` 不得作为可信身份来源。当前 P0 尚未建立独立用户表，因此店铺协作阶段暂以可信 `openid` 作为 `userId` 写入成员记录和操作日志。

后续所有业务云函数必须复用成员校验：先从可信 `openid` 解析当前有效 `storeMembers` 记录，再使用该记录中的 `storeId` 过滤和写入业务数据。任何需要指定目标店铺或业务对象的接口，都必须校验目标对象归属于当前成员的 `storeId`，不得允许客户端通过传入任意 `storeId` 访问其他店铺数据。

测试补充：

- `tests/auth/get-current-context.test.ts`
- `tests/store/create-store.test.ts`
- `tests/store/join-by-invite-code.test.ts`

当前已完成 Milestone 2 的数据模型与鉴权核心内容；尚未开始 Step 14，因此尚未实现供应商轻量字典。

<!-- architecture-step-14 -->

## 2026-05-02 Step 14 架构补充

项目已实现供应商轻量字典能力，新增云函数供应商模块文件：

- `cloudfunctions/supplier/manage-suppliers.ts`
- `cloudfunctions/supplier/index.ts`

`manage-suppliers.ts` 包含可测试的核心逻辑：通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以成员记录中的 `storeId` 作为供应商读写边界。未加入店铺的用户不能创建、查询、修改或停用供应商。

供应商能力覆盖：

- 创建供应商：字段限制为 P0 所需的 `name`、可选 `note`、`status`、`createdByUserId`、`createdAt`、`updatedAt` 和 `storeId`。
- 查询供应商：默认只返回当前店铺 `active` 供应商，用于入库页面获取可用供应商列表；可通过 `includeDisabled` 查询包含停用项的管理视图。
- 修改供应商：允许修改名称和备注，不触碰商品、库存或历史入库记录。
- 停用供应商：仅将 `suppliers.status` 更新为 `disabled`，不删除供应商记录，不修改历史商品的 `supplierId`。

同店供应商名称不允许重复，创建和改名时均按当前成员的 `storeId + name` 查询去重；不同店铺可以使用相同供应商名称。所有写操作都会写入 `operationLogs`，目标类型为 `supplier`，操作人来自当前成员 `userId`。

`cloudfunctions/supplier/index.ts` 是微信云函数入口，使用 `action` 分发：

- `createSupplier`
- `listSuppliers`
- `updateSupplier`
- `disableSupplier`

测试补充：

- `tests/supplier/manage-suppliers.test.ts`

测试覆盖同店重复名称拒绝、不同店同名允许、默认查询可用供应商、修改供应商、停用供应商不影响历史商品记录、未绑定用户拒绝和输入校验。

当前尚未开始 Step 15，因此尚未实现默认颜色/尺码预设或自定义颜色/尺码字典。

<!-- architecture-step-15 -->

## 2026-05-02 Step 15 架构补充

项目已实现颜色和尺码字典能力，新增云函数字典模块文件：

- `cloudfunctions/dictionary/manage-dictionaries.ts`
- `cloudfunctions/dictionary/index.ts`

`shared/constants/domain.ts` 已补充默认预设常量：

- `DEFAULT_COLOR_VALUES`
- `DEFAULT_SIZE_VALUES`

云函数侧 `manage-dictionaries.ts` 包含可测试的核心逻辑：通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以成员记录中的 `storeId` 作为自定义字典值的读写边界。未加入店铺的用户不能查询或新增自定义颜色/尺码。

字典能力覆盖：

- 查询字典选项：按 `dictionaryType` 返回系统默认预设和当前店铺启用的自定义值。
- 新增自定义字典值：写入 `customDictionaries`，字段包括 `storeId`、`dictionaryType`、`value`、`enabled`、`createdByUserId`、`createdAt` 和 `updatedAt`。
- 重复校验：同店同类型同值不允许重复，也不允许新增与默认预设重复的值。
- 店铺隔离：自定义值只按当前成员 `storeId` 查询和写入，不同店铺的自定义颜色/尺码互不影响。

`cloudfunctions/dictionary/index.ts` 是微信云函数入口，使用 `action` 分发：

- `listDictionaryOptions`
- `addCustomDictionaryItem`

测试补充：

- `tests/dictionary/manage-dictionaries.test.ts`

测试覆盖新店铺可见默认颜色和尺码、新增自定义颜色后可再次选择、新增自定义尺码会规范化、不同店铺自定义值隔离、拒绝重复值、未绑定用户拒绝和输入校验。

Step 15 完成时尚未开始 Step 16，因此当时尚未实现图片上传能力。

<!-- architecture-step-16 -->

## 2026-05-02 Step 16 架构补充

项目已实现图片上传基础能力，新增云函数上传模块文件：

- `cloudfunctions/upload/upload-images.ts`
- `cloudfunctions/upload/index.ts`

`upload-images.ts` 包含可测试的核心逻辑：通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以成员记录中的 `storeId` 作为图片云存储路径的店铺边界。未加入店铺的用户不能上传商品图片。

图片能力覆盖：

- 商品主图：`usage` 为 `product_main`，路径写入 `stores/{storeId}/products/{productId}/main/`。
- 商品补充图片：`usage` 为 `product_extra`，路径写入 `stores/{storeId}/products/{productId}/extra/`。
- 存放位置图片：`usage` 为 `location`，路径写入 `stores/{storeId}/products/{productId}/location/`。
- 压缩展示图：上传原图后自动生成默认展示用压缩版本，路径位于对应用途目录下的 `compressed/` 子目录；页面默认可读取返回结果中的 `compressedFileId` 和 `compressedCloudPath`。

数据库不保存图片二进制，只保存图片文件标识和元信息。`shared/types/domain.ts` 中的 `CloudImageRef` 已补充可选的 `thumbnailCloudPath` 和 `compressedCloudPath`，用于后续商品主图、补充图片和位置图片字段保存云文件引用。

上传接口只支持 `uploadProductImage` action，输入包括 `productId`、`usage`、`fileName`、`mimeType` 和图片内容。接口会校验图片用途、图片类型、文件名、内容大小和当前店铺成员身份。当前 P0 未接入 OCR、AI 图片识别或相似款搜索，也没有暴露识别类 action。

`cloudfunctions/upload/index.ts` 是微信云函数入口，使用 `wx-server-sdk` 的 `uploadFile` 写入云存储，并继续通过 `getWXContext().OPENID` 获取可信身份来源。

测试补充：

- `tests/upload/upload-images.test.ts`

测试覆盖商品主图路径、补充图片路径、位置图片路径、成员校验、自动压缩展示图生成、输入校验和拒绝识别类 action。

Step 16 完成时尚未开始 Step 17，因此当时尚未实现新款商品建档。

<!-- architecture-step-17 -->

## 2026-05-02 Step 17 架构补充

项目已实现新款商品建档能力，新增云函数商品模块文件：

- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`

`create-product.ts` 包含可测试的核心逻辑：通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以成员记录中的 `storeId` 作为商品、库存、入库记录、库存流水和操作日志的写入边界。未加入店铺的用户不能创建新款商品。

新款建档能力覆盖：

- 必填校验：商品主图、款号、一级类型、二级类型、尺码、数量、进价、供应商。
- 可选字段：颜色、商品描述、补充图片、存放位置文字、存放位置图片。
- 分类校验：男装仅允许上衣、外套、裤子；女装允许上衣、外套、裙子、裤子。
- 供应商校验：供应商必须属于当前店铺且处于 `active` 状态。
- 款号唯一：同店 `storeId + skuCode` 已存在时拒绝新建，并提示走已有款补货；不同店铺可使用相同款号。
- 库存明细：每个颜色/尺码录入项创建一条 `inventoryItems`，初始 `currentStock` 和 `totalInboundCount` 等于本次数量，销量和店主换货累计为 0。
- 入库记录：每个库存明细创建一条 `stockEntries`，来源为 `new_product_stock_in`，`estimatedRemainingQuantity` 初始等于入库数量。
- 库存流水：每个库存明细创建一条 `stockMovements`，类型为 `stock_in`，不影响销量，影响库存年龄估算，并写入同一个 `operationGroupId`。
- 操作日志：商品创建成功后写入 `operationLogs`，目标类型为 `product`，摘要为 `create_product_with_stock_in`。

新款建档的多集合写入通过数据库事务执行；事务中创建 `products`、`inventoryItems`、`stockEntries`、`stockMovements` 和 `operationLogs`，避免出现商品或库存半完成状态。当前步骤只实现新款建档，不实现已有款补货。

`cloudfunctions/product/index.ts` 是微信云函数入口，使用 `action: "createProductWithStockIn"` 分发到新款建档能力，并继续使用 `wx-server-sdk` 的 `getWXContext().OPENID` 作为可信身份来源。

测试补充：

- `tests/product/create-product.test.ts`

测试覆盖成功创建商品及库存相关记录、缺少主图/款号/分类/进价/供应商失败、同店重复款号失败、不同店同款号允许、供应商跨店或停用失败、未绑定用户失败、颜色可选、库存项和图片用途校验。

Step 17 完成时尚未开始 Step 18，因此当时尚未实现已有款补货。

<!-- architecture-step-18 -->

## 2026-05-02 Step 18 架构补充

项目已实现已有款补货能力，扩展商品模块文件：

- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`

`create-product.ts` 新增 `restockExistingProduct` 核心逻辑，并通过 `product` 云函数入口的 `action: "restockExistingProduct"` 分发。该能力继续通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以当前成员的 `storeId` 作为商品、库存明细、入库记录、库存流水和操作日志的读写边界。

已有款补货能力覆盖：

- 商品校验：目标商品必须属于当前店铺，且 `deletionStatus` 为 `active`。
- 供应商校验：若输入新供应商，则必须属于当前店铺且处于 `active` 状态；未输入时沿用商品原供应商。
- 进价处理：若输入补货进价，则本次 `stockEntries.purchasePrice` 使用输入值；未输入时沿用商品原进价。
- 已有颜色尺码：按当前店铺、商品、颜色和尺码查找 `inventoryItems`，累加 `currentStock` 与 `totalInboundCount`，保留累计销量和累计店主换货数量。
- 新颜色尺码：未找到对应库存明细时创建新的 `inventoryItems`，初始库存和累计入库数量等于本次补货数量，累计销量和累计店主换货数量为 0。
- 入库记录：每个补货项创建一条 `stockEntries`，来源为 `restock`，`estimatedRemainingQuantity` 初始等于本次补货数量。
- 库存流水：每个补货项创建一条 `stockMovements`，类型为 `stock_in`，不影响销量，影响库存年龄估算，并写入同一个 `operationGroupId`。
- 操作日志：补货成功后写入 `operationLogs`，目标类型为 `product`，摘要为 `restock_existing_product`。

已有款补货的多集合写入通过数据库事务执行；事务中更新或创建 `inventoryItems`，并新增 `stockEntries`、`stockMovements` 和 `operationLogs`，避免出现库存已变但入库记录或流水缺失的半完成状态。当前步骤只实现已有款补货，不实现商品列表或详情查询。

测试补充：

- `tests/product/create-product.test.ts`

测试覆盖已有颜色尺码补货后库存增加、新颜色尺码补货后创建库存明细、无颜色尺码与有颜色尺码分离、补货生成入库记录和库存流水、补货不计入销量且参与库存年龄估算、商品不存在/已删除/跨店拒绝、供应商跨店或停用拒绝、未绑定用户拒绝和输入校验。

当前尚未开始 Step 19，因此尚未实现商品列表和详情查询。

<!-- architecture-step-19 -->

## 2026-05-02 Step 19 架构补充

项目已实现商品列表和商品详情查询能力，继续扩展商品云函数模块：

- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`

`create-product.ts` 新增 `listProducts` 和 `getProductDetail` 只读查询能力，并通过 `product` 云函数入口的 `action: "listProducts"` 与 `action: "getProductDetail"` 分发。两个查询能力继续通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以当前成员的 `storeId` 作为商品、库存、供应商、入库记录、库存流水和操作日志的读取边界。

商品列表查询能力覆盖：

- 默认只查询当前店铺 `deletionStatus` 为 `active` 的商品，已删除商品不会出现在默认列表。
- 支持按款号、描述、一级类型、二级类型、颜色、尺码、供应商、库存状态、滞留状态和断码状态筛选。
- 列表项聚合返回商品主图、款号、一级/二级类型、描述、当前总库存、进价、供应商名称、位置状态、位置文字和库存状态集合。
- 颜色、尺码、库存状态和断码状态基于 `inventoryItems` 明细聚合判断；滞留状态在当前阶段只读取已有商品字段，不提前实现后续分析阶段的滞留规则计算。

商品详情查询能力覆盖：

- 查询当前店铺下指定商品，默认同样只允许读取未删除商品。
- 返回商品基础信息、主图、补充图、进价、供应商名称、存放位置文字和位置图片。
- 返回该商品下所有颜色/尺码 `inventoryItems` 明细，供详情页完整展示各颜色尺码库存。
- 汇总返回总库存、累计销量、最近 14 天和最近 30 天销售数量、库存年龄摘要以及最近操作日志摘要。
- 库存年龄摘要基于 `stockEntries.estimatedRemainingQuantity` 仍大于 0 的入库记录估算，返回最早入库时间、最早库存年龄天数、估算剩余数量和入库记录摘要；该能力保持产品文档中“估算、仅供参考”的边界，不引入严格批次管理。

本步骤只实现只读查询和展示聚合，不实现商品基础信息修改、位置修改或任何库存字段覆盖能力。商品信息和位置修改仍留待用户验证 Step 19 后再进入 Step 20。

测试补充：

- `tests/product/product-queries.test.ts`

测试覆盖商品列表展示字段、款号搜索、类型筛选、供应商筛选、颜色/尺码/库存状态筛选、默认排除已删除商品、商品详情完整颜色尺码库存、销量摘要、库存年龄摘要、操作日志摘要和查询输入校验。
<!-- architecture-step-20 -->

## 2026-05-03 Step 20 架构补充

项目已实现商品基础信息和存放位置修改能力，继续扩展商品云函数模块：
- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`

`create-product.ts` 新增 `updateProductInfoAndLocation` 核心逻辑，并通过 `product` 云函数入口的 `action: "updateProductInfoAndLocation"` 分发。该能力继续通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以当前成员的 `storeId` 作为商品更新边界；目标商品必须属于当前店铺且 `deletionStatus` 为 `active`。

商品修改接口采用白名单字段更新，仅允许修改商品基础信息和库位相关字段，包括一/二级分类、商品描述、主图、补充图片、供应商、进价、存放位置文字和存放位置图片。若修改供应商，会校验供应商属于当前店铺且处于可用状态。修改成功后只更新 `products` 文档并写入 `operationLogs`，日志摘要为 `update_product_info_and_location`。

该接口明确拒绝库存相关字段，例如 `currentStock`、`totalInboundCount`、`totalSoldCount`、`totalOwnerExchangeCount`、`stockStatus`、`inventoryItems`、`stockItems`、`stockEntries` 和 `stockMovements`。商品信息修改不会直接写入 `inventoryItems`、`stockEntries` 或 `stockMovements`，因此不会绕过库存流水规则。库存变化仍必须由后续专门库存操作云函数产生流水。

测试补充：
- `tests/product/product-queries.test.ts`

测试覆盖商品描述、商品类型、存放位置文字和位置图片修改，修改后操作日志可通过详情查询；同时覆盖商品修改接口拒绝库存字段且不会改变当前库存。

Step 20 完成时尚未开始 Step 21，FIFO 纯规则仍待用户验证 Step 20 后再实施。
<!-- architecture-step-21 -->

## 2026-05-03 Step 21 架构补充

项目已进入库存核心阶段，并完成 FIFO 纯规则模块。新增共享规则入口：
- `shared/rules/fifo.ts`
- `shared/rules/index.ts`

`shared/rules/fifo.ts` 提供 `deductStockEntriesByFifo` 纯函数，用于根据某个库存明细的入库记录列表和本次扣减数量，计算每条入库记录扣减后的 `estimatedRemainingQuantityAfterDeduction`。该函数不访问数据库，不依赖云函数上下文，也不写入任何集合，后续销售出库、店主换货出库、顾客换货出库和库存校正等云函数可在事务内调用该规则，并自行把计算结果写回 `stockEntries`。

FIFO 规则按 `entryDate` 从早到晚扣减；同一入库时间下按入库记录 id 稳定排序。返回结果保留输入入库记录顺序，另提供 `deductions` 列表记录实际被扣减的入库记录和数量。若本次扣减数量大于可用的估算剩余库存，函数返回 `ok: false` 和 `reason: "insufficient_stock"`，不会产生部分扣减结果。

测试补充：
- `tests/inventory/inventory.test.ts`

测试覆盖单条入库记录扣减、多条入库记录按最早入库优先扣减、跨多条入库记录扣减、扣减数量超过可用库存时失败，以及规则不修改输入对象。

Step 21 只实现 FIFO 纯规则，尚未开始 Step 22 的销售出库云函数，也未写入库存、流水或操作日志集合。
<!-- architecture-step-22 -->

## 2026-05-03 Step 22 架构补充

项目已实现销售出库云函数能力，继续扩展商品云函数模块：
- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`

`create-product.ts` 新增 `sellOutInventoryItem` 核心逻辑，并通过 `product` 云函数入口的 `action: "sellOutInventoryItem"` 分发。该能力继续通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以当前成员的 `storeId` 作为商品、库存明细、入库记录、库存流水和操作日志的读写边界。

销售出库能力覆盖：
- 出库前校验当前用户已绑定店铺。
- 目标商品必须属于当前店铺且 `deletionStatus` 为 `active`。
- 目标 `inventoryItems` 必须属于当前店铺和目标商品。
- 出库数量必须为正整数，且不能超过 `inventoryItems.currentStock`。
- 事务内读取目标库存明细对应的 `stockEntries`，调用 `shared/rules` 中的 `deductStockEntriesByFifo` 按最早 `entryDate` 优先扣减估算剩余库存。
- 成功出库后更新 `stockEntries.estimatedRemainingQuantity`、`inventoryItems.currentStock`、`inventoryItems.totalSoldCount`、`inventoryItems.lastSoldAt`、`inventoryItems.stockStatus` 和 `updatedAt`。
- 出库后当前库存为 0 时标记 `out_of_stock`，当前库存不超过 2 时标记 `low_stock`，其余为 `normal`。
- 写入 `stockMovements`，类型为 `sell_out`，`quantityChange` 为负数，`affectsSales` 和 `affectsInventoryAge` 均为 `true`。
- 写入 `operationLogs`，动作为 `stock_out`，摘要为 `sell_out_inventory_item`，并关联本次库存流水。

销售出库的 `stockEntries`、`inventoryItems`、`stockMovements` 和 `operationLogs` 多集合写入均在数据库事务中执行，避免出现库存已减少但缺少销售流水或操作日志的半完成状态。`getProductDetail` 已可基于 `sell_out` 流水统计最近 14 天和 30 天销量，并基于扣减后的 `stockEntries.estimatedRemainingQuantity` 展示 FIFO 估算剩余库存。

测试补充：
- `tests/inventory/sell-out.test.ts`

测试覆盖销售出库成功后当前库存减少、累计销量增加、最近 14 天/30 天销量统计、FIFO 估算剩余库存变化、超库存出库拒绝、销售出库操作日志记录，以及库存流水写入失败时事务回滚库存和入库记录。

本步骤只实现销售出库，尚未开始 Step 23 的店主换货出库。
<!-- architecture-step-23 -->

## 2026-05-03 Step 23 架构补充

项目已实现店主换货出库云函数能力，继续扩展商品云函数模块：
- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`

`create-product.ts` 新增 `ownerExchangeOutInventoryItem` 核心逻辑，并通过 `product` 云函数入口的 `action: "ownerExchangeOutInventoryItem"` 分发。该能力继续通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以当前成员的 `storeId` 作为商品、库存明细、入库记录、库存流水和操作日志的读写边界。

店主换货出库能力覆盖：
- 出库前校验当前用户已绑定店铺。
- 目标商品必须属于当前店铺且 `deletionStatus` 为 `active`。
- 目标 `inventoryItems` 必须属于当前店铺和目标商品。
- 出库数量必须为正整数，且不能超过 `inventoryItems.currentStock`。
- 事务内读取目标库存明细对应的 `stockEntries`，调用 `shared/rules` 中的 `deductStockEntriesByFifo` 按最早 `entryDate` 优先扣减估算剩余库存。
- 成功出库后更新 `stockEntries.estimatedRemainingQuantity`、`inventoryItems.currentStock`、`inventoryItems.totalOwnerExchangeCount`、`inventoryItems.stockStatus` 和 `updatedAt`。
- 店主换货出库不会更新 `inventoryItems.totalSoldCount` 或 `lastSoldAt`。
- 写入 `stockMovements`，类型为 `owner_exchange_out`，`quantityChange` 为负数，`affectsSales` 为 `false`，`affectsInventoryAge` 为 `true`。
- 写入 `operationLogs`，动作为 `stock_out`，摘要为 `owner_exchange_out_inventory_item`，并关联本次库存流水。

店主换货出库的 `stockEntries`、`inventoryItems`、`stockMovements` 和 `operationLogs` 多集合写入均在数据库事务中执行，避免出现库存已减少但缺少换货流水或操作日志的半完成状态。`getProductDetail` 的最近 14 天和 30 天销量统计仍只统计 `sell_out` 且 `affectsSales` 为 `true` 的流水，因此店主换货出库不会进入销售统计；库存年龄估算会基于扣减后的 `stockEntries.estimatedRemainingQuantity` 变化。

测试补充：
- `tests/inventory/owner-exchange-out.test.ts`

测试覆盖店主换货出库成功后当前库存减少、累计店主换货数增加、累计销量和最近 14 天/30 天销量不增加、FIFO 估算剩余库存变化、超库存出库拒绝、店主换货出库操作日志记录，以及库存流水写入失败时事务回滚库存和入库记录。

本步骤只实现店主换货出库，尚未开始 Step 24 的顾客退货。
<!-- architecture-step-24 -->

## 2026-05-03 Step 24 架构补充

项目已实现顾客退货云函数能力，继续扩展商品云函数模块：
- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`

`create-product.ts` 新增 `customerReturnInventoryItem` 核心逻辑，并通过 `product` 云函数入口的 `action: "customerReturnInventoryItem"` 分发。该能力继续通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以当前成员的 `storeId` 作为商品、库存明细、入库记录、库存流水和操作日志的读写边界。

顾客退货能力覆盖：
- 退货前校验当前用户已绑定店铺。
- 目标商品必须属于当前店铺且 `deletionStatus` 为 `active`。
- 目标 `inventoryItems` 必须属于当前店铺和目标商品。
- 退货数量必须为正整数。
- 成功退货后更新 `inventoryItems.currentStock`、`inventoryItems.totalInboundCount`、`inventoryItems.stockStatus` 和 `updatedAt`。
- 顾客退货不会更新 `inventoryItems.totalSoldCount` 或 `lastSoldAt`，也不接收或记录退款金额、售价字段。
- 写入新的 `stockEntries`，来源为 `customer_return`，`entryDate` 为退货发生时间，`estimatedRemainingQuantity` 初始等于退货数量，因此退回商品的库存年龄从退货当天开始估算。
- 写入 `stockMovements`，类型为 `customer_return`，`quantityChange` 为正数，`affectsSales` 为 `false`，`affectsInventoryAge` 为 `true`。
- 写入 `operationLogs`，动作为 `stock_in`，摘要为 `customer_return_inventory_item`，并关联本次库存流水。

顾客退货的 `inventoryItems`、`stockEntries`、`stockMovements` 和 `operationLogs` 多集合写入均在数据库事务中执行，避免出现库存已增加但缺少退货入库记录、流水或操作日志的半完成状态。`getProductDetail` 的最近 14 天和 30 天销量统计仍只统计 `sell_out` 且 `affectsSales` 为 `true` 的流水，因此顾客退货不会进入销售统计；库存年龄摘要会包含退货当天生成的入库记录。

测试补充：
- `tests/inventory/customer-return.test.ts`

测试覆盖顾客退货成功后库存增加、生成 `customer_return` 入库记录、退货库存年龄从退货时间开始、退货不增加累计销量和最近销量、不记录退款金额或售价、已删除商品拒绝，以及库存流水写入失败时事务回滚库存和入库记录。

本步骤只实现顾客退货，尚未开始 Step 25 的顾客换货。
<!-- architecture-step-25 -->

## 2026-05-03 Step 25 架构补充

项目已实现顾客换货云函数能力，继续扩展商品云函数模块：
- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`

`create-product.ts` 新增 `customerExchangeInventoryItem` 核心逻辑，并通过 `product` 云函数入口的 `action: "customerExchangeInventoryItem"` 分发。该能力继续通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以当前成员的 `storeId` 作为退回商品、换出商品、库存明细、入库记录、库存流水和操作日志的读写边界。

顾客换货能力覆盖：
- 换货前校验当前用户已绑定店铺。
- 退回商品和换出商品都必须属于当前店铺且 `deletionStatus` 为 `active`。
- 退回库存明细和换出库存明细都必须属于当前店铺和各自商品。
- 退回数量和换出数量必须为正整数，换出数量不能超过换出库存明细的当前库存。
- 事务内先读取换出库存明细对应的 `stockEntries`，调用 `shared/rules` 中的 `deductStockEntriesByFifo` 按最早 `entryDate` 优先扣减估算剩余库存。
- 成功换货后，退回侧更新 `inventoryItems.currentStock`、`totalInboundCount`、`stockStatus` 和 `updatedAt`，并新增来源为 `customer_return` 的退货入库记录。
- 成功换货后，换出侧更新 `inventoryItems.currentStock`、`stockStatus` 和 `updatedAt`，不会更新 `totalSoldCount`、`lastSoldAt` 或 `totalOwnerExchangeCount`。
- 写入两条 `stockMovements`，类型均为 `customer_exchange`：退回侧 `quantityChange` 为正数，换出侧 `quantityChange` 为负数，二者使用相同 `operationGroupId`。
- 顾客换货流水 `affectsSales` 为 `false`，`affectsInventoryAge` 为 `true`，因此不会计入销量，但会参与库存年龄估算。
- 写入一条 `operationLogs`，动作为 `stock_out`，摘要为 `customer_exchange_inventory_item`，并关联换出侧流水。

顾客换货的 `inventoryItems`、`stockEntries`、`stockMovements` 和 `operationLogs` 多集合写入均在数据库事务中执行，退回入库和换出出库作为同一个操作组整体成功或整体失败，避免出现只退回成功或只换出成功的半完成状态。由于顾客换货使用独立的 `customer_exchange` 流水类型，不写入 `owner_exchange_out`，后续批发市场换货清单候选不会把顾客换货误认为店主换货出库。

测试补充：
- `tests/inventory/customer-exchange.test.ts`

测试覆盖顾客换货成功后原商品库存增加、新商品库存减少、换出商品 FIFO 估算剩余库存正确变化、顾客换货不增加累计销量和最近销量、不生成 `owner_exchange_out` 流水、操作日志记录顾客换货摘要，以及库存流水写入失败时事务回滚退回侧库存、换出侧库存和入库记录。

本步骤只实现顾客换货，尚未开始 Step 26 的库存校正。
<!-- architecture-step-26 -->

## 2026-05-03 Step 26 架构补充

项目已实现库存校正云函数能力，继续扩展商品云函数模块：
- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`

`create-product.ts` 新增 `adjustInventoryStock` 核心逻辑，并通过 `product` 云函数入口的 `action: "adjustInventoryStock"` 分发。该能力继续通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以当前成员的 `storeId` 作为商品、库存明细、入库记录、库存流水和操作日志的读写边界。

库存校正能力覆盖：
- 校正前校验当前用户已绑定店铺。
- 目标商品必须属于当前店铺且 `deletionStatus` 为 `active`。
- 目标 `inventoryItems` 必须属于当前店铺和目标商品。
- 实际库存 `actualStock` 必须为非负整数，且必须与系统当前库存不同。
- 校正原因 `reason` 必填，写入库存流水的 `reason` 字段。
- 当实际库存小于系统库存时，差额作为负向库存校正，事务内读取目标库存明细对应的 `stockEntries`，调用 `deductStockEntriesByFifo` 按最早 `entryDate` 优先扣减估算剩余库存。
- 当实际库存大于系统库存时，差额作为正向库存校正，新增来源为 `stock_adjustment_increase` 的 `stockEntries`，`entryDate` 为校正发生时间，`estimatedRemainingQuantity` 初始等于增加数量。
- 成功校正后更新 `inventoryItems.currentStock`、`stockStatus` 和 `updatedAt`；校正增加时同步增加 `totalInboundCount`，校正减少时不改变累计入库数量。
- 库存校正不会更新 `totalSoldCount`、`lastSoldAt` 或 `totalOwnerExchangeCount`。
- 写入 `stockMovements`，类型为 `stock_adjustment`，`quantityChange` 为正数或负数，`affectsSales` 为 `false`，`affectsInventoryAge` 为 `true`，并记录校正原因。
- 写入 `operationLogs`，动作为 `adjust`，摘要为 `adjust_inventory_stock`，并关联本次库存流水。

库存校正的 `inventoryItems`、`stockEntries`、`stockMovements` 和 `operationLogs` 多集合写入均在数据库事务中执行，避免出现库存已校正但缺少 FIFO 扣减、校正入库记录、流水或操作日志的半完成状态。`getProductDetail` 的销量统计仍只统计 `sell_out` 且 `affectsSales` 为 `true` 的流水，因此库存校正不会进入累计销量或最近销量统计。

测试补充：
- `tests/inventory/stock-adjustment.test.ts`

测试覆盖校正减少时库存减少和 FIFO 扣减、校正增加时库存增加并生成 `stock_adjustment_increase` 入库记录、校正原因必填、实际库存不能为负且不能与当前库存相同、库存校正不计入销量，以及库存流水写入失败时事务回滚库存和入库记录。

本步骤只实现库存校正，尚未开始 Step 27 的最近一次库存操作撤销。
<!-- architecture-step-27 -->

## 2026-05-03 Step 27 架构补充

项目已实现最近一次库存操作撤销能力，继续扩展商品云函数模块：
- `cloudfunctions/product/create-product.ts`
- `cloudfunctions/product/index.ts`

`create-product.ts` 新增 `undoLastInventoryOperation` 核心逻辑，并通过 `product` 云函数入口的 `action: "undoLastInventoryOperation"` 分发。该能力继续通过可信云函数运行时获取 `openid`，查询当前有效 `storeMembers` 记录，并以当前成员的 `storeId` 和 `userId` 作为撤销边界。

撤销能力覆盖：
- “最近一次”定义为当前店铺内、当前操作人最近一条仍为 `normal` 的可撤销库存流水。
- 可撤销流水类型包括 `sell_out`、`owner_exchange_out`、`customer_return`、`customer_exchange` 和 `stock_adjustment`。
- 撤销以 `operationGroupId` 为单位执行；顾客换货这类一增一减操作会作为同一个操作组整体撤销。
- 原始可撤销流水会被标记为 `undoStatus: "undone"`，防止重复撤销。
- 撤销会为原操作组内每条流水写入一条反向 `stockMovements`，类型为 `undo`，`quantityChange` 为原流水数量变化的相反数，并通过 `relatedMovementId` 关联原流水。
- 撤销会写入 `operationLogs`，动作为 `undo`，摘要为 `undo_last_inventory_operation`，并关联本次反向流水。

撤销后的库存重算采用账本重算方式：以受影响库存明细的有效入库记录为基础，排除已撤销操作组生成的入库记录，再按仍有效的负向库存流水重新执行 FIFO 扣减。随后重算并写回 `stockEntries.estimatedRemainingQuantity`、`inventoryItems.currentStock`、`totalInboundCount`、`totalSoldCount`、`totalOwnerExchangeCount`、`lastSoldAt`、`stockStatus` 和 `updatedAt`。这种方式避免直接猜测原操作曾扣减了哪条入库记录，能让售卖出库、店主换货、顾客退货、顾客换货和库存校正撤销后都回到当前账本一致状态。

撤销的 `inventoryItems`、`stockEntries`、`stockMovements` 和 `operationLogs` 多集合写入均在数据库事务中执行，避免出现原流水已标记撤销但库存未重算、或库存已恢复但缺少反向流水和操作日志的半完成状态。A 操作人只能撤销自己的最近一次可撤销库存操作，不能撤销同店其他操作人的库存操作。

测试补充：
- `tests/inventory/undo-last-operation.test.ts`

测试覆盖售卖出库撤销、店主换货出库撤销、顾客退货撤销、顾客换货整组撤销、库存校正减少撤销、库存校正增加撤销、已撤销操作不能重复撤销，以及 A 用户不能撤销 B 用户最近一次库存操作。

本步骤只实现最近一次库存操作撤销，尚未开始 Step 28 的库存核心里程碑架构更新。
