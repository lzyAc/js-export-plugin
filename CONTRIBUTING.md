# 贡献指南

感谢你考虑为这个项目贡献代码！

## 开发环境

1. Fork 本仓库
2. 克隆到本地
3. 在 [即时设计开发者模式](https://js.design) 中加载 `plugin/` 目录
4. 修改代码后刷新插件即可看到效果

## 代码规范

- 插件代码使用 ES5（`var` 而非 `let/const`），以确保 js.design 插件沙箱的兼容性
- UI 代码无限制，可以使用任何现代 CSS/JS 特性
- 提交前请确保插件能正常导出页面和选中节点

## 提交 PR

1. 创建功能分支：`git checkout -b feat/your-feature`
2. 提交更改：`git commit -m "feat: add ..."`
3. 推送到分支：`git push origin feat/your-feature`
4. 创建 Pull Request

## 发布

提交 PR 后维护者会审核并合并到 main 分支。
