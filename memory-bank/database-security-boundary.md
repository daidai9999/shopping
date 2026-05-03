<!-- memory-bank:database-security-boundary -->

# 数据库安全边界

> 版本：V1.0
> 日期：2026-05-02
> 对应实施计划：Step 9
> 适用范围：盘货通 P0 CloudBase / 微信云开发云数据库

## 1. 设计原则

- 用户身份只能由云函数通过微信登录上下文可信获取，不信任客户端传入的 `openId`、`userId` 或 `operatorUserId`。
- 所有业务数据必须按 `storeId` 隔离；云函数在读写前必须校验当前用户是目标店铺的有效成员。
- 客户端不得直接修改库存关键字段、库存流水、入库记录、清单关键状态或操作日志。
- 涉及多个集合的写操作必须优先使用 CloudBase 数据库事务。
- 如果运行环境无法覆盖某个事务场景，必须使用幂等键、失败补偿或回滚策略，避免出现库存已变但流水或日志缺失的半完成状态。
- 本文只定义安全边界和一致性策略，不实现 Step 10 的当前用户上下文云函数。

## 2. 客户端访问边界

### 2.1 允许客户端只读的集合

客户端只读也必须受店铺成员校验和 `storeId` 过滤约束。实际落地时推荐优先通过云函数读取，只有确认为展示型、低风险、查询条件固定的场景才允许客户端只读。

| 集合 | 客户端访问建议 | 说明 |
|---|---|---|
| `stores` | 只读当前用户所属店铺的基础展示字段 | 不暴露其他店铺，不允许客户端按任意邀请码枚举 |
| `storeMembers` | 只读当前店铺成员展示字段 | 不允许客户端修改成员状态或伪造身份 |
| `suppliers` | 可只读当前店铺可用供应商 | 用于入库选择、筛选和清单分组 |
| `products` | 可只读当前店铺未删除商品及详情 | 默认排除已删除商品，回收站读取仍须按店铺过滤 |
| `inventoryItems` | 可只读当前店铺库存明细 | 只能展示库存，不允许客户端写当前库存 |
| `stockEntries` | 建议通过云函数只读摘要 | 可用于库存年龄估算明细展示，不允许客户端修改估算剩余数量 |
| `stockMovements` | 建议通过云函数只读摘要 | 可用于流水展示，不允许客户端新增或撤销流水 |
| `listOverrides` | 建议通过清单云函数读取最终视图 | 客户端不应直接读取后自行合并实时规则 |
| `operationLogs` | 建议通过云函数只读摘要 | 用于操作记录展示 |
| `customDictionaries` | 可只读当前店铺启用字典项 | 用于颜色、尺码选择 |

### 2.2 禁止客户端直写的集合和字段

客户端不得直接写以下集合或关键字段：

| 集合 | 禁止直写内容 |
|---|---|
| `stores` | `inviteCode`、`memberCount`、`createdByUserId` |
| `storeMembers` | 全部写操作 |
| `products` | 创建商品、删除状态、恢复状态、会影响库存的任何字段 |
| `inventoryItems` | `currentStock`、`totalInboundCount`、`totalSoldCount`、`totalOwnerExchangeCount`、`lastSoldAt`、`stockStatus` |
| `stockEntries` | 全部写操作，尤其是 `quantity`、`estimatedRemainingQuantity` |
| `stockMovements` | 全部写操作 |
| `listOverrides` | `status`、`suggestedQuantity`、`actualHandledQuantity`、`manualOverride`、`processingDate` |
| `operationLogs` | 全部写操作 |
| `customDictionaries` | 新增、停用和修改自定义字典项 |

## 3. 必须通过云函数的写操作

以下写操作必须通过云函数执行，并在云函数内完成身份、成员、店铺归属和业务规则校验：

| 写操作 | 主要涉及集合 | 一致性要求 |
|---|---|---|
| 创建店铺 | `stores`、`storeMembers`、`operationLogs` | 事务或等价一致性 |
| 邀请码加入店铺 | `stores`、`storeMembers`、`operationLogs` | 事务或等价一致性，防止成员数超 2 |
| 创建供应商 | `suppliers`、`operationLogs` | 同店名称去重 |
| 修改或停用供应商 | `suppliers`、`operationLogs` | 保留历史商品关联 |
| 新增自定义颜色 / 尺码 | `customDictionaries`、`operationLogs` | 同店同类型去重 |
| 新款入库 | `products`、`inventoryItems`、`stockEntries`、`stockMovements`、`operationLogs` | 事务优先 |
| 已有款补货 | `products`、`inventoryItems`、`stockEntries`、`stockMovements`、`operationLogs` | 事务优先 |
| 售卖出库 | `inventoryItems`、`stockEntries`、`stockMovements`、`operationLogs` | 事务优先 |
| 店主换货出库 | `inventoryItems`、`stockEntries`、`stockMovements`、`operationLogs` | 事务优先 |
| 顾客退货 | `inventoryItems`、`stockEntries`、`stockMovements`、`operationLogs` | 事务优先 |
| 顾客换货 | `inventoryItems`、`stockEntries`、`stockMovements`、`operationLogs` | 必须整体一致 |
| 库存校正 | `inventoryItems`、`stockEntries`、`stockMovements`、`operationLogs` | 事务优先，必须记录原因 |
| 撤销最近一次库存操作 | `inventoryItems`、`stockEntries`、`stockMovements`、`operationLogs` | 事务优先，必须防重复撤销 |
| 修改商品基础信息 | `products`、`operationLogs` | 不允许修改库存 |
| 删除或恢复商品 | `products`、`operationLogs` | 已删除商品不参与分析和清单候选 |
| 手动添加清单项 | `listOverrides`、`operationLogs` | 按自然日处理周期 |
| 删除清单项 | `listOverrides`、`operationLogs` | 当前处理周期内不再自动出现 |
| 修改清单数量 | `listOverrides`、`operationLogs` | 后续查询优先展示人工数量 |
| 修改清单状态 | `listOverrides`、`operationLogs` | 覆盖待处理、已装袋、已进货、已换货、暂不处理 |
| 清空已处理项 | `listOverrides`、`operationLogs` | 不删除商品、库存和流水 |

## 4. 敏感写操作清单

Step 9 验证要求中的敏感写操作均归入云函数边界：

- 入库。
- 出库。
- 店主换货出库。
- 顾客退货。
- 顾客换货。
- 库存校正。
- 撤销。
- 清单状态修改。

扩展敏感写操作还包括：

- 创建店铺。
- 邀请码加入店铺。
- 删除商品。
- 恢复商品。
- 创建、修改或停用供应商。
- 新增或停用自定义字典项。

## 5. 多集合写入一致性策略

### 5.1 事务优先场景

以下场景必须优先使用数据库事务：

- 新款入库。
- 已有款补货。
- 售卖出库。
- 店主换货出库。
- 顾客退货。
- 顾客换货。
- 库存校正。
- 撤销最近一次库存操作。
- 创建店铺并创建首个成员。
- 邀请码加入店铺并更新成员数量。

事务内至少应保证：

- 业务主记录写入成功。
- 库存明细更新成功。
- 入库记录或 FIFO 估算剩余数量更新成功。
- 库存流水写入成功。
- 操作日志写入成功。

### 5.2 事务不可用时的等价一致性策略

如果 CloudBase 当前运行环境无法覆盖某个事务场景，必须同时采用以下策略：

- 使用 `operationGroupId` 作为幂等键，确保同一次业务操作重复提交不会重复扣减或重复增加库存。
- 写入库存流水时记录 `operationGroupId`、`relatedMovementId` 和操作类型，便于检测半完成状态。
- 每个云函数在执行前先检查同一 `operationGroupId` 是否已完成，已完成则返回已有结果。
- 任何中间步骤失败时，必须执行补偿或回滚；无法自动补偿时，必须记录可排查的异常状态，并拒绝返回成功。
- 不允许出现库存已更新但缺少 `stockMovements` 或 `operationLogs` 的成功响应。

### 5.3 关键场景策略

| 场景 | 一致性策略 |
|---|---|
| 新款入库 | 事务中创建 `products`、`inventoryItems`、`stockEntries`、`stockMovements`、`operationLogs`；若任一失败整体失败 |
| 已有款补货 | 事务中更新或创建 `inventoryItems`，新增 `stockEntries`、`stockMovements`、`operationLogs` |
| 售卖出库 | 事务中校验当前库存、扣减 `inventoryItems`、按 FIFO 更新 `stockEntries`、新增 `stockMovements`、新增 `operationLogs` |
| 店主换货出库 | 同售卖出库，但 `affectsSales` 必须为 `false` |
| 顾客退货 | 事务中增加 `inventoryItems`，新增退货来源 `stockEntries`、`stockMovements`、`operationLogs` |
| 顾客换货 | 退回增加和换出扣减必须在同一事务或同一幂等操作组内完成 |
| 库存校正 | 根据差额执行 FIFO 扣减或新增校正入库记录，并生成流水和日志 |
| 撤销 | 事务中写入反向流水，标记原流水已撤销，并重算库存及入库估算剩余数量 |
| 清单状态修改 | 写入 `listOverrides` 和 `operationLogs`，不得直接修改库存；已换货后是否出库由库存云函数处理 |

## 6. 客户端不得直接修改当前库存

任何页面、服务封装或工具函数都不得直接写：

- `inventoryItems.currentStock`
- `inventoryItems.totalInboundCount`
- `inventoryItems.totalSoldCount`
- `inventoryItems.totalOwnerExchangeCount`
- `stockEntries.estimatedRemainingQuantity`
- `stockMovements`
- `operationLogs`

所有库存变化必须通过库存类云函数完成，且必须生成库存流水和操作日志。

## 7. Step 9 验证结论

- 本文明确列出敏感写操作。
- 敏感写操作包含入库、出库、换货、退货、库存校正、撤销和清单状态修改。
- 本文没有任何指令允许客户端直接修改当前库存。
- 入库、出库、换货、退货、库存校正、撤销等多集合写入场景均定义了事务优先或等价一致性策略。
- 当前尚未开始 Step 10。
