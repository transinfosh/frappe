# Frappe 核心应用代理执行说明

适用于本目录及子目录，补充 [Bench 根规则](../../AGENTS.md)。

## 高影响核心区域

`apps/frappe` 为框架底层，改动可能波及全部业务应用。以下相对本应用根目录的路径默认视为高影响范围：`frappe/public/*`、`frappe/desk/*`、`frappe/core/*`、`frappe/www/*`、`frappe/model/*`、`frappe/database/*`。

## 框架核心约束

- **先查全工作区调用方**：修改公共 Python/JS API、白名单方法、钩子、事件契约、字段语义或系统默认行为前，必须先 grep 本地全部 `apps/` 的调用方，新参数放末尾带默认值、不翻转已有默认值。
- **严禁业务渗透**：禁止将任何业务 app（如 `base`/`srm`/`tbi`/`tai`/`tflow` 等）的专属逻辑写入 `apps/frappe`；框架提供钩子，业务由各 app 自行实现。
- **保守最小改动**：不为局部任务重构公共底层模块，优先匹配相邻模块既有写法；涉及权限、事务、缓存、队列、模型元数据与表单底层行为时优先保持兼容。
- **Desk UI 规范**：优先使用 `frappe.utils.icon()`、`es-button`、`es-badge` 与 `var(--*)` token，禁止行内样式与 `!important`。
- **热路径克制**：不为低频场景向每次请求、`doc.save()` 或 `frappe.boot` 增加额外开销。

## 验证

```bash
# 隔离站点运行对应模块测试（Bench 根目录）
bench --site <isolated-site> run-tests --app frappe --module <module>
```

- 改动涉及公共 API、权限、事务或数据库层时，必须在最终总结中明确列出影响范围、兼容评估与剩余风险。
