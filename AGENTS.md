# AGENTS.md instructions for E:\shopping

## Project Context

This workspace contains product and technical planning documents for `盘货通`, a WeChat Mini Program for township couple-run clothing stores.

Primary documents:

- `memory-bank/design-document.md`: product design document.
- `memory-bank/tech-stack.md`: recommended technical stack and engineering constraints.
- `memory-bank/implementation-plan.md`: step-by-step implementation plan for AI developers.
- `memory-bank/architecture.md`: current architecture notes, updated after major milestones.
- `memory-bank/progress.md`: implementation progress notes.

## File Deletion Rules

禁止批量删除文件或目录。

不要使用：

- `del /s`
- `rd /s`
- `rmdir /s`
- `Remove-Item -Recurse`
- `rm -rf`

需要删除文件时，只能一次删除一个明确路径的文件。

正确示例：

```powershell
Remove-Item "C:\path\to\file.txt"
```

如果需要批量删除文件，应停止操作，并向用户请求，让用户手动删除。

## Editing Guidance

- Keep documents in Markdown.
- Use UTF-8 encoding.
- Prefer concise, implementation-ready product and engineering documentation.
- Do not introduce code or framework scaffolding unless explicitly requested.

## 重要提示

写任何代码前必须完整阅读 memory-bank/architecture.md

写任何代码前必须完整阅读 memory-bank/design-document.md

每完成一个重大功能或里程碑后，必须更新 memory-bank/architecture.md
