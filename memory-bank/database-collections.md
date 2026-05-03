<!-- memory-bank:database-collections -->

# 云数据库集合清单

> 版本：V1.0
> 日期：2026-05-02
> 对应实施计划：Step 8
> 适用范围：盘货通 P0 CloudBase / 微信云开发云数据库

## 1. 设计原则

- P0 使用 CloudBase 云数据库，不要求使用 PostgreSQL、MySQL 或其他关系型数据库。
- 所有业务集合必须包含或关联 `storeId`，以店铺作为数据隔离单位。
- 库存、流水、入库记录、清单覆盖和操作日志之间通过 ID 字段关联，不引入关系型数据库约束。
- 关键索引用于支撑 P0 查询、去重和排序；最终索引创建方式可在后续部署说明或初始化脚本中落地。
- 数据库安全边界和客户端读写权限不在本步骤定义，后续由 Step 9 单独设计。

## 2. 集合总览

| 集合 | 用途 | 店铺隔离 |
|---|---|---|
| `stores` | 存储店铺基础信息和邀请码 | 自身为隔离根 |
| `storeMembers` | 存储店铺成员、微信 openid 和经营者身份 | 包含 `storeId` |
| `suppliers` | 存储轻量供应商字典 | 包含 `storeId` |
| `products` | 存储商品档案 | 包含 `storeId` |
| `inventoryItems` | 存储颜色 / 尺码库存明细 | 包含 `storeId` |
| `stockEntries` | 存储入库记录，用于 FIFO 库存年龄估算 | 包含 `storeId` |
| `stockMovements` | 存储库存流水 | 包含 `storeId` |
| `listOverrides` | 存储清单人工覆盖记录 | 包含 `storeId` |
| `operationLogs` | 存储业务操作日志 | 包含 `storeId` |
| `customDictionaries` | 存储店铺自定义颜色、尺码等字典项 | 包含 `storeId` |

## 3. 集合明细

### 3.1 `stores`

用途：

- 记录店铺名称、邀请码、成员数量和创建人。
- 作为所有业务数据的隔离根。

关键字段：

- `_id`
- `name`
- `inviteCode`
- `memberCount`
- `createdByUserId`
- `createdAt`
- `updatedAt`

关键索引：

| 索引字段 | 目的 |
|---|---|
| `inviteCode` | 通过邀请码加入店铺 |
| `createdByUserId` | 查询用户创建的店铺 |

### 3.2 `storeMembers`

用途：

- 记录微信用户与店铺的绑定关系。
- 记录经营者身份、加入方式和成员状态。

关键字段：

- `_id`
- `storeId`
- `userId`
- `openId`
- `operatorRole`
- `joinMethod`
- `joinedAt`
- `status`

关键索引：

| 索引字段 | 目的 |
|---|---|
| `openId` | 根据微信身份查找当前店铺上下文 |
| `storeId + openId` | 校验用户是否属于指定店铺 |
| `storeId + status` | 统计店铺有效成员 |

### 3.3 `suppliers`

用途：

- 记录店铺内的轻量供应商字典。
- 支持入库选择、商品筛选和清单按供应商分组。

关键字段：

- `_id`
- `storeId`
- `name`
- `note`
- `status`
- `createdByUserId`
- `createdAt`
- `updatedAt`

关键索引：

| 索引字段 | 目的 |
|---|---|
| `storeId + name` | 同店供应商名称去重 |
| `storeId + status` | 查询当前店铺可用供应商 |

### 3.4 `products`

用途：

- 记录商品档案，包括款号、分类、图片、供应商、进价和存放位置。
- 已删除商品仍保留历史记录，通过删除状态控制是否参与列表、排行和清单。

关键字段：

- `_id`
- `storeId`
- `skuCode`
- `primaryCategory`
- `secondaryCategory`
- `description`
- `mainImage`
- `extraImages`
- `supplierId`
- `purchasePrice`
- `locationText`
- `locationImage`
- `deletionStatus`
- `deletedAt`
- `createdByUserId`
- `createdAt`
- `updatedAt`

关键索引：

| 索引字段 | 目的 |
|---|---|
| `storeId + skuCode` | 同一店铺内款号唯一 |
| `storeId + supplierId` | 按供应商筛选商品和清单分组 |
| `storeId + primaryCategory + secondaryCategory` | 按商品分类筛选 |
| `storeId + deletionStatus` | 默认排除已删除商品 |

### 3.5 `inventoryItems`

用途：

- 记录商品颜色 / 尺码维度的当前库存和累计统计。
- 支持库存查询、缺货提醒、断码提醒和出入库校验。

关键字段：

- `_id`
- `storeId`
- `productId`
- `color`
- `size`
- `currentStock`
- `totalInboundCount`
- `totalSoldCount`
- `totalOwnerExchangeCount`
- `lastSoldAt`
- `stockStatus`
- `createdAt`
- `updatedAt`

关键索引：

| 索引字段 | 目的 |
|---|---|
| `storeId + productId` | 查询商品下所有库存明细 |
| `storeId + productId + color + size` | 定位唯一颜色 / 尺码明细 |
| `storeId + stockStatus` | 查询缺货、快缺货、断码提醒 |

### 3.6 `stockEntries`

用途：

- 记录每次增加库存的来源和数量。
- 支撑 FIFO 库存年龄估算和滞留判断。

关键字段：

- `_id`
- `storeId`
- `productId`
- `inventoryItemId`
- `source`
- `entryDate`
- `quantity`
- `estimatedRemainingQuantity`
- `supplierId`
- `purchasePrice`
- `operatorUserId`
- `createdAt`

关键索引：

| 索引字段 | 目的 |
|---|---|
| `storeId + inventoryItemId + entryDate` | FIFO 按最早入库记录扣减 |
| `storeId + productId` | 查询商品库存年龄估算明细 |
| `storeId + supplierId` | 按供应商追溯入库记录 |

### 3.7 `stockMovements`

用途：

- 记录每一次库存变化。
- 支撑库存追溯、销量统计、撤销和操作排查。

关键字段：

- `_id`
- `storeId`
- `productId`
- `inventoryItemId`
- `operationType`
- `quantityChange`
- `affectsSales`
- `affectsInventoryAge`
- `reason`
- `operatorUserId`
- `operationTime`
- `undoStatus`
- `relatedMovementId`
- `operationGroupId`

关键索引：

| 索引字段 | 目的 |
|---|---|
| `storeId + inventoryItemId + operationTime` | 查询库存明细流水 |
| `storeId + productId + operationTime` | 查询商品流水和销量统计 |
| `storeId + operatorUserId + operationTime` | 查询当前操作人最近一次可撤销库存操作 |
| `storeId + operationType + operationTime` | 分析售卖出库等特定操作 |

### 3.8 `listOverrides`

用途：

- 记录用户对进货清单和换货清单的人工处理结果。
- 与实时规则候选合并，形成最终清单视图。

关键字段：

- `_id`
- `storeId`
- `listType`
- `productId`
- `inventoryItemId`
- `suggestedQuantity`
- `actualHandledQuantity`
- `suggestionReason`
- `supplierId`
- `source`
- `status`
- `manualOverride`
- `processingDate`
- `operatorUserId`
- `createdAt`
- `updatedAt`

关键索引：

| 索引字段 | 目的 |
|---|---|
| `storeId + listType + processingDate` | 查询当天清单人工覆盖 |
| `storeId + listType + inventoryItemId + processingDate` | 合并单个清单候选的人工覆盖 |
| `storeId + supplierId + listType + processingDate` | 按供应商分组清单 |
| `storeId + status + processingDate` | 查询待处理或已处理清单项 |

### 3.9 `operationLogs`

用途：

- 记录关键业务操作的操作人、对象、动作和摘要。
- 支撑店主查看历史操作和研发排查库存问题。

关键字段：

- `_id`
- `storeId`
- `targetType`
- `targetId`
- `action`
- `summary`
- `operatorUserId`
- `operationTime`
- `relatedMovementId`
- `relatedProductId`

关键索引：

| 索引字段 | 目的 |
|---|---|
| `storeId + operationTime` | 按时间查看店铺操作记录 |
| `storeId + targetType + targetId + operationTime` | 查看某个对象的操作记录 |
| `storeId + operatorUserId + operationTime` | 查看某个成员的操作记录 |

### 3.10 `customDictionaries`

用途：

- 记录店铺自定义颜色、尺码等字典项。
- 与默认预设一起用于入库录入和筛选。

关键字段：

- `_id`
- `storeId`
- `dictionaryType`
- `value`
- `enabled`
- `createdByUserId`
- `createdAt`
- `updatedAt`

关键索引：

| 索引字段 | 目的 |
|---|---|
| `storeId + dictionaryType + value` | 同店同类型自定义值去重 |
| `storeId + dictionaryType + enabled` | 查询可用自定义字典项 |

## 4. Step 8 验证结论

- 集合清单与 `memory-bank/tech-stack.md` 推荐集合一致。
- `products` 已明确 `storeId + skuCode` 用于店铺内款号唯一。
- 所有业务集合都包含或关联 `storeId`。
- 本文档没有要求使用关系型数据库。
- 数据库安全边界留待 Step 9 单独设计。
