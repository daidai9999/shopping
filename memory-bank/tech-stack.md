# 《盘货通》技术栈推荐

> 版本：V1.0  
> 日期：2026-05-02  
> 基于文档：`memory-bank/design-document.md`  
> 目标：为 P0 选择一套简单但健壮、适合快速上线和后续演进的技术栈

---

## 1. 推荐结论

盘货通 P0 推荐采用：

```text
微信原生小程序
+ TypeScript
+ 腾讯云 CloudBase / 微信云开发
+ Node.js 云函数
+ 云数据库
+ 云存储
```

这是当前最适合盘货通 P0 的组合。

原因很直接：

- 产品形态已经明确为微信小程序优先。
- P0 不做多端，不需要引入 Taro / uni-app 这类跨端框架。
- P0 不做复杂后台，不需要一开始自建服务器。
- 核心业务需要云端可靠处理库存流水、FIFO、清单规则和双人协作。
- 商品图片、位置图片、补充图片天然适合使用云存储。
- 微信登录、openid、云开发调用链路更短，适合快速验证 MVP。

---

## 2. 技术栈总览

| 层级 | 推荐技术 | 说明 |
|---|---|---|
| 小程序端 | 微信原生小程序 + TypeScript + WXML / WXSS | 简单、稳定、贴近微信能力 |
| UI 组件 | 微信原生组件 + 少量 WeUI 风格组件 | 避免引入重 UI 框架 |
| 后端 | 腾讯云 CloudBase / 微信云开发 | 承载云函数、数据库、存储 |
| 云函数运行时 | Node.js 20.19 | 使用 TypeScript 编写业务逻辑，编译后部署 |
| 数据库 | CloudBase 云数据库 | 存储店铺、成员、商品、库存、流水、清单 |
| 图片存储 | CloudBase 云存储 | 存储商品主图、补充图、位置图 |
| 登录鉴权 | 微信登录 openid + 店铺成员表 | 按店铺隔离数据 |
| 业务规则测试 | Vitest | 测试库存、FIFO、排行、清单规则 |
| 代码质量 | ESLint + Prettier | 保持 TypeScript 代码一致性 |
| 部署 | 微信开发者工具 + CloudBase CLI | P0 使用 dev / prod 环境 |

---

## 3. 为什么这套技术栈适合盘货通

### 3.1 足够简单

盘货通 P0 是一个微信小程序，不是多端产品。原生小程序可以直接使用微信的登录、拍照、图片上传、小程序页面栈、云开发能力，减少中间层。

不引入跨端框架，可以避免：

- 框架版本适配问题；
- 小程序能力封装不完整；
- 构建链路变复杂；
- 后续调试成本增加。

### 3.2 足够健壮

盘货通的核心风险不是页面展示，而是库存数据不准。

因此以下能力必须放在云函数中集中处理：

- 入库；
- 售卖出库；
- 店主换货出库；
- 顾客退货；
- 顾客换货；
- 库存校正；
- FIFO 库存年龄估算；
- 清单生成；
- 清单人工覆盖；
- 操作流水记录；
- 撤销。

客户端只负责采集输入和展示结果，不直接改库存关键字段。

### 3.3 适合图片优先

P0 需要商品主图、补充图片、存放位置图片。云存储可以直接保存图片文件，数据库只保存：

- 文件 ID；
- 临时访问 URL 或云文件路径；
- 图片用途；
- 上传人；
- 上传时间。

这样数据库不会承载大文件，列表和详情页也更容易做图片加载优化。

### 3.4 适合双人协作

微信 openid + 店铺成员表可以满足 P0 的双人协作：

- 用户登录后识别 openid；
- 根据 openid 查找所属店铺；
- 云函数校验用户是否为店铺成员；
- 所有数据按 `storeId` 隔离；
- 操作流水记录 `operatorUserId` 和展示身份。

---

## 4. 分层架构

### 4.1 小程序端

小程序端职责：

- 页面展示；
- 表单录入；
- 图片拍摄与上传；
- 调用云函数；
- 展示云函数返回的商品、库存、排行和清单结果；
- 做基础输入校验。

小程序端不负责：

- 直接修改库存；
- 直接写入库存流水；
- 直接维护入库记录估算剩余数量；
- 自行计算最终爆款、滞留、清单候选；
- 绕过成员身份校验访问其他店铺数据。

推荐页面组织：

```text
miniprogram/
  pages/
    home/
    onboarding/
    inventory-list/
    product-detail/
    stock-in/
    stock-out/
    adjustment/
    hot-ranking/
    stagnant-ranking/
    shortage-alerts/
    purchase-list/
    exchange-list/
    market-mode/
    recycle-bin/
  components/
    product-card/
    sku-grid/
    supplier-section/
    status-tag/
    image-uploader/
  utils/
  services/
  types/
```

### 4.2 云函数层

云函数层职责：

- 鉴权和店铺成员校验；
- 写入业务数据；
- 维护库存一致性；
- 生成库存流水；
- 执行 FIFO 扣减；
- 计算爆款、滞留、缺货、断码；
- 生成进货 / 换货清单候选；
- 处理清单人工覆盖；
- 记录操作日志。

推荐云函数分组：

```text
cloudfunctions/
  auth/
  store/
  product/
  supplier/
  inventory/
  analytics/
  list/
  upload/
  operation-log/
```

核心云函数建议：

| 云函数 | 职责 |
|---|---|
| `auth.getCurrentContext` | 获取当前用户、店铺、成员身份 |
| `store.createStore` | 创建店铺并生成邀请码 |
| `store.joinByInviteCode` | 通过邀请码加入店铺 |
| `product.createProductWithStockIn` | 新款建档并入库 |
| `product.restockExistingProduct` | 已有款补货 |
| `inventory.sellOut` | 售卖出库 |
| `inventory.ownerExchangeOut` | 店主换货出库 |
| `inventory.customerReturn` | 顾客退货 |
| `inventory.customerExchange` | 顾客换货 |
| `inventory.adjustStock` | 库存校正 |
| `inventory.undoLastOperation` | 撤销最近一次库存操作 |
| `analytics.getHotRanking` | 爆款排行 |
| `analytics.getStagnantRanking` | 滞留款排行 |
| `analytics.getShortageAlerts` | 缺货和断码提醒 |
| `list.getPurchaseList` | 获取进货清单实时视图 |
| `list.getExchangeList` | 获取换货清单实时视图 |
| `list.updateItemOverride` | 修改数量、删除、标记状态 |

### 4.3 云数据库

云数据库用于存储结构化数据。

推荐集合：

```text
stores
storeMembers
suppliers
products
inventoryItems
stockEntries
stockMovements
listOverrides
operationLogs
customDictionaries
```

集合说明：

| 集合 | 说明 |
|---|---|
| `stores` | 店铺信息、邀请码 |
| `storeMembers` | 店铺成员、openid、身份 |
| `suppliers` | 轻量供应商字典 |
| `products` | 商品档案 |
| `inventoryItems` | 商品颜色 / 尺码库存明细 |
| `stockEntries` | 入库记录，用于 FIFO 估算 |
| `stockMovements` | 库存流水 |
| `listOverrides` | 清单人工覆盖记录 |
| `operationLogs` | 操作记录 |
| `customDictionaries` | 自定义颜色、尺码等字典 |

关键索引建议：

| 集合 | 索引 |
|---|---|
| `products` | `storeId + skuCode` 唯一约束 |
| `products` | `storeId + supplierId` |
| `products` | `storeId + category1 + category2` |
| `inventoryItems` | `storeId + productId` |
| `inventoryItems` | `storeId + productId + color + size` |
| `stockEntries` | `storeId + inventoryItemId + entryDate` |
| `stockMovements` | `storeId + inventoryItemId + operationTime` |
| `stockMovements` | `storeId + operatorUserId + operationTime` |
| `listOverrides` | `storeId + listType + inventoryItemId` |
| `operationLogs` | `storeId + operationTime` |

### 4.4 云存储

云存储用于保存：

- 商品主图；
- 商品补充图片；
- 存放位置图片。

推荐路径：

```text
stores/{storeId}/products/{productId}/main/{fileName}
stores/{storeId}/products/{productId}/extra/{fileName}
stores/{storeId}/products/{productId}/location/{fileName}
```

图片上传规则：

- 小程序端负责选择和压缩图片。
- 上传前通过云函数或安全规则校验用户属于该店铺。
- 数据库保存图片文件 ID、用途、上传人、上传时间。
- P0 不做 AI 图片识别，不做相似图索引。

### 4.5 权限与安全

权限原则：

- 用户身份来自微信登录 openid。
- 所有业务数据必须带 `storeId`。
- 所有云函数都必须校验当前用户是否属于目标店铺。
- 客户端不得传入任意 `operatorUserId` 作为可信身份。
- 敏感写操作不得由客户端直写数据库。

敏感写操作包括：

- 创建店铺；
- 加入店铺；
- 创建商品并入库；
- 补货；
- 出库；
- 店主换货；
- 顾客退货；
- 顾客换货；
- 库存校正；
- 撤销；
- 删除商品；
- 修改清单状态。

### 4.6 日志与排查

P0 至少保留两类日志：

1. 业务操作日志：给店主和客服排查库存变化。
2. 云函数执行日志：给研发排查异常。

业务操作日志写入 `operationLogs`，包括：

- 操作人；
- 操作时间；
- 操作对象；
- 操作摘要；
- 关联流水 ID；
- 关联商品 ID。

---

## 5. 核心工程约束

### 5.1 库存类写操作只能走云函数

客户端不能直接修改：

- `inventoryItems.currentStock`；
- `inventoryItems.totalInboundCount`；
- `inventoryItems.totalSoldCount`；
- `stockEntries.estimatedRemainingCount`；
- `stockMovements`；
- `listOverrides` 中的关键状态。

所有库存变化必须由云函数完成，并保证：

- 库存数量正确；
- 入库记录正确；
- 库存流水正确；
- 操作日志正确；
- 相关提醒和清单可重新计算。

### 5.2 FIFO 必须服务端实现

FIFO 库存年龄估算必须在云函数中实现。

扣减类操作包括：

- 售卖出库；
- 店主换货出库；
- 顾客换货中的换出商品；
- 库存校正减少。

增加类操作包括：

- 新款入库；
- 已有款补货；
- 顾客退货；
- 库存校正增加。

### 5.3 清单采用实时规则视图

进货清单和换货清单不建议存一份固定快照作为唯一来源。

推荐方式：

- 云函数实时计算系统候选项；
- 读取 `listOverrides` 合并用户手动修改、删除、标记状态；
- 返回最终清单视图给小程序端。

这样可以避免库存变化后清单长期过期。

### 5.4 图片能力 P0 不接 AI/OCR

P0 仅支持：

- 拍照建档；
- 商品主图展示；
- 图片浏览找货；
- 位置图片。

P0 不接入：

- OCR；
- 吊牌识别；
- AI 图片识别；
- 拍照相似款搜索；
- 向量数据库。

P1 再评估 CloudBase AI、腾讯云 OCR、独立图片检索服务或向量检索方案。

---

## 6. 推荐项目结构

```text
shopping/
  miniprogram/
    app.ts
    app.json
    app.wxss
    pages/
    components/
    services/
    utils/
    types/

  cloudfunctions/
    auth/
    store/
    product/
    supplier/
    inventory/
    analytics/
    list/
    operation-log/

  shared/
    types/
    constants/
    rules/
    validators/

  tests/
    inventory/
    analytics/
    list/

  memory-bank/
    architecture.md
    design-document.md
    implementation-plan.md
    progress.md
    tech-stack.md

  package.json
  tsconfig.json
  eslint.config.js
  prettier.config.js
```

说明：

- `shared/types` 放前后端共享类型。
- `shared/rules` 放可测试的纯业务规则，如爆款、滞留、缺货、断码判断。
- `cloudfunctions` 调用共享规则，并负责数据库读写和事务处理。
- `tests` 重点覆盖纯业务规则和库存计算。

当前项目文档统一放在 `memory-bank/`。后续真正建工程时，应继续维护该目录中的设计、技术栈、实施计划、架构和进度文档。

---

## 7. 测试策略

### 7.1 单元测试

使用 Vitest 测试纯业务规则：

- FIFO 扣减；
- 库存校正增加 / 减少；
- 售卖出库是否计入销量；
- 店主换货是否不计入销量；
- 顾客退货是否生成新入库年龄；
- 爆款 Top 20% 规则；
- 滞留风险规则；
- 严重滞留规则；
- 缺货规则；
- 断码规则；
- 清单候选生成；
- 清单人工覆盖合并。

### 7.2 云函数集成测试

重点测试：

- 创建店铺；
- 邀请码加入；
- 新款入库；
- 已有款补货；
- 售卖出库；
- 店主换货出库；
- 顾客退货；
- 顾客换货；
- 库存校正；
- 撤销最近一次库存操作。

### 7.3 小程序端测试

重点测试：

- 入库表单是否足够顺；
- 图片上传是否稳定；
- 商品列表筛选是否准确；
- 出库是否能快速完成；
- 市场模式弱网下已加载内容是否可查看；
- 清单状态修改失败时是否提示重试。

---

## 8. 部署与环境

### 8.1 环境划分

P0 推荐至少两个环境：

| 环境 | 用途 |
|---|---|
| dev | 开发和联调 |
| prod | 正式用户使用 |

如果上线前测试周期较长，可以增加：

| 环境 | 用途 |
|---|---|
| staging | 上线前验收 |

### 8.2 部署方式

推荐：

- 小程序端使用微信开发者工具上传。
- 云函数使用 CloudBase CLI 部署。
- 云数据库集合和索引通过初始化脚本或部署说明创建。

### 8.3 配置管理

不同环境应隔离：

- CloudBase 环境 ID；
- 云存储桶；
- 云数据库；
- 小程序配置；
- 日志级别。

不要在代码中硬编码生产环境 ID。

---

## 9. 不推荐方案

### 9.1 不推荐 P0 使用 Taro / uni-app

原因：

- P0 没有多端需求。
- 跨端框架会增加构建链路和调试成本。
- 微信原生能力已经覆盖拍照、上传、登录、云开发调用。
- 小团队早期更需要稳定、直接、低抽象成本。

如果后续明确要做 H5、App 或多个小程序平台，再重新评估。

### 9.2 不推荐 P0 自建服务器

例如一开始就使用：

- NestJS；
- Express；
- Koa；
- Spring Boot；
- 自建 Docker 服务。

原因：

- 会增加服务器运维、部署、安全、监控成本。
- P0 业务规模和复杂度还不需要。
- 微信云开发已经能覆盖登录、云函数、数据库、存储。

如果后续需要复杂报表、Web 管理后台、跨平台 API、复杂权限，再考虑独立后端。

### 9.3 不推荐 P0 使用 PostgreSQL / MySQL

原因：

- 需要自建或购买数据库服务。
- 需要额外处理连接、迁移、备份、权限、运维。
- P0 数据模型虽然有关系，但规模和查询复杂度可由云数据库承载。

如果后续出现复杂经营分析、多表报表、强事务审计需求，再考虑迁移到关系型数据库。

### 9.4 不推荐 P0 引入 AI / OCR / 向量检索

原因：

- 设计文档已明确 P0 不做拍照自动识别、相似款搜索、款号 OCR。
- 识别不准会伤害用户对库存系统的信任。
- 会显著增加技术复杂度和成本。
- P0 的核心验证是库存闭环，而不是识别准确率。

---

## 10. P1 演进方向

当 P0 验证成立后，可以按以下方向演进：

### 10.1 款号 OCR / 吊牌识别

可选方案：

- 腾讯云 OCR；
- 微信生态内可用 OCR 能力；
- CloudBase AI 相关能力。

接入原则：

- 识别结果必须让用户确认。
- 识别失败不能阻断手动录入。
- OCR 只辅助录入款号，不直接创建商品。

### 10.2 商品图片相似款识别

可选方案：

- 独立图片检索服务；
- 向量检索服务；
- 云端异步生成图片特征。

接入原则：

- 只作为辅助找货。
- 结果展示为“可能是这些商品”。
- 不自动出库，不自动改库存。

### 10.3 独立后台或 Web 管理端

当出现客服、运营、批量处理、复杂报表需求时，再考虑：

- React Web 管理后台；
- 独立 API 服务；
- 关系型数据库；
- 更完整的权限模型。

---

## 11. 最终建议

盘货通 P0 最重要的是库存可信、操作简单、上线快。

因此，首选方案是：

```text
微信原生小程序 + TypeScript
+ CloudBase 云函数
+ CloudBase 云数据库
+ CloudBase 云存储
```

这套技术栈能让团队把精力放在真正关键的业务闭环上：

- 商品拍照建档；
- 看图找货；
- 库存流水；
- FIFO 库存年龄估算；
- 爆款 / 滞留 / 缺货 / 断码提醒；
- 进货 / 换货清单；
- 双人协作。

P0 不要把复杂度花在多端框架、自建后端、AI 识别或重型数据库上。等库存闭环被真实店主验证后，再按 P1 逐步增强。

---

## 12. 参考资料

- CloudBase 快速开始：https://cloud.tencent.com/document/product/876/41391/
- CloudBase 云函数开发说明：https://docs.cloudbase.net/cloud-function/develop/introduce
- Taro 文档：https://docs.taro.zone/docs/2.x/
