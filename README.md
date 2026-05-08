# 即时设计 → 页面代码生成

**Design Data Exporter + Claude Skill**

从 即时设计 (js.design) 一键导出设计稿数据结构，配合 Claude/Cowork 自动生成页面代码。

不需要手动量尺寸、抄颜色、数间距 — 插件会提取完整的节点树、样式、布局信息，然后交给 Claude 直接还原成可运行的 HTML/CSS/JS 代码。

---

## 目录

- [效果演示](#效果演示)
- [整体流程](#整体流程)
- [快速开始](#快速开始)
  - [1. 安装插件](#1-安装插件到即时设计)
  - [2. 安装 Skill](#2-安装-skill-到-claude)
  - [3. 使用](#3-使用)
- [项目文件说明](#项目文件说明)
- [插件数据结构说明](#插件数据结构说明)
- [桥接服务（可选）](#桥接服务可选)
- [FAQ](#faq)
- [开发](#开发)

---

## 效果演示

从即时设计导出设计稿 → Claude 自动生成页面：

```
┌─────────────┐     ┌──────────────────┐     ┌──────────────┐
│ 即时设计设计稿 │ ──→ │ 插件导出 JSON 数据 │ ──→ │ Claude 分析生成 │
│  (js.design)  │     │  (design_export_*.json)  │  (HTML页面)   │
└─────────────┘     └──────────────────┘     └──────────────┘
```

示例输出：打开 [`auction-platform.html`](./auction-platform.html) 查看从设计稿生成的收藏品拍卖平台页面。

---

## 整体流程

### 第一步：即时设计中运行插件

在 js.design 中打开设计文件 → 运行插件 → 点击「导出当前页面」或「导出选中节点」→ 点击「💾 保存到文件」

> 文件命名格式：`design_export_{页面名称}_{时间戳}.json`

### 第二步：提供给 Claude

把导出的 JSON 文件发给 Claude。

### 第三步：告诉需求

Claude 会问你要用什么技术栈（HTML/React/Vue）、是否响应式、需要什么交互效果。

### 第四步：自动生成代码

Claude 分析设计数据，严格还原布局、颜色、字体、间距，生成可直接运行的页面代码。

---

## 快速开始

### 1. 安装插件到即时设计

#### 方式一：加载本地插件（推荐开发测试）

1. 下载本仓库到本地
2. 打开 [即时设计](https://js.design)
3. 顶部菜单 → **插件** → **开发者模式** → **加载已解压的插件**
4. 选择本仓库的 `plugin/` 文件夹（包含 `manifest.json`）
5. 插件会出现在插件面板中，点击即可运行

#### 方式二：发布到插件市场（公开分享）

在即时设计开发者后台提交审核，发布后用户可直接搜索安装。

### 2. 安装 Skill 到 Claude

本项目的 Skill 文件让 Claude 知道如何分析设计数据并生成代码。

#### 方式一：一键安装（需要 Cowork 平台支持）

将 [`skill/design-export-to-code.skill.md`](./skill/design-export-to-code.skill.md) 通过 Cowork 的 `/save-skill` 命令保存到账户。

#### 方式二：手动复制

在 Claude 对话中直接粘贴 skill 内容，或引用以下命令：

> 从 即时设计 (js.design) 导出设计数据，分析后根据需求生成页面代码。

然后说明你的需求即可。

### 3. 使用

完成安装后：

1. 在 js.design 中打开你的设计文件
2. 运行 **Design Data Exporter** 插件
3. 选择「导出当前页面」或「导出选中节点」
4. 点击「💾 保存到文件」
5. 把下载的 JSON 文件发给 Claude
6. 告诉 Claude 你的技术栈和需求
7. Claude 分析数据并生成代码

---

## 项目文件说明

```
jishi-plugin/
├── README.md                          # 本文档
├── LICENSE                            # 开源许可
│
├── plugin/                            # 即时设计插件
│   ├── manifest.json                  # 插件清单
│   ├── code.js                        # 插件主代码 (数据提取引擎)
│   └── ui.html                        # 插件 UI 界面
│
├── skill/                             # Claude Skill
│   └── design-export-to-code.skill.md # Skill 指令文件
│
├── example/                           # 示例文件
│   ├── example-data.json              # 示例导出的设计数据（精简版）
│   └── ...                            # 其他示例
│
├── server/                            # 桥接服务（可选）
│   └── bridge_server.py               # HTTP 服务，接收插件数据自动保存
│
├── archive/                           # 旧版本存档
│   ├── main.js                        # v1 版插件代码
│   └── code.js.test                   # 测试文件
│
├── auction-platform.html              # 从设计稿生成的示例页面
└── design-export-to-code.skill.md     # Skill 文档
```

### 核心文件说明

#### `plugin/code.js` — 数据提取引擎

插件核心，递归遍历即时设计节点树，提取：

- 节点位置 (x, y, width, height, rotation)
- Auto Layout 布局参数 (flexbox 等效属性)
- 颜色填充 (SOLID/GRADIENT/IMAGE)
- 描边 (strokes)
- 阴影效果 (DROP_SHADOW/INNER_SHADOW)
- 文本属性 (字体、字号、字重、行高)
- 圆角 (cornerRadius)
- 组件/实例引用
- 组件属性定义
- 全局样式 Token (Paint/Text/Effect Styles)

架构：Sandbox(提取数据) → `postMessage` → UI(保存文件/剪贴板)

#### `plugin/ui.html` — 用户界面

提供按钮操作：
- **导出当前页面** — 导出整个页面的所有节点
- **导出选中节点** — 只导出画布上选中的节点
- **💾 保存到文件** — 下载为 JSON 文件
- **📋 复制到剪贴板** — 复制到剪贴板粘贴使用

---

## 插件数据结构说明

导出的 JSON 包含完整的节点树和样式信息：

```json
{
  "source": "jsdesign",
  "version": "1.0",
  "exportedAt": "2026-05-08T09:55:59.470Z",
  "selection": [
    {
      "id": "节点ID",
      "name": "节点名称",
      "type": "FRAME|RECTANGLE|TEXT|COMPONENT|INSTANCE|GROUP|ELLIPSE|LINE|VECTOR",
      "visible": true,
      "x": 0, "y": 0,
      "width": 1440, "height": 1024,
      "rotation": 0,
      "layoutMode": "HORIZONTAL|VERTICAL|NONE",
      "primaryAxisAlignItems": "MIN|CENTER|MAX|SPACE_BETWEEN",
      "counterAxisAlignItems": "MIN|CENTER|MAX",
      "paddingLeft": 16, "paddingRight": 16,
      "paddingTop": 24, "paddingBottom": 24,
      "itemSpacing": 24,
      "cornerRadius": 8,
      "fills": [{ "type": "SOLID", "color": {"r":255,"g":255,"b":255,"a":1}, "hex": "#ffffff" }],
      "strokes": [{ "type": "SOLID", "color": {...}, "hex": "#eee", "strokeWeight": 1 }],
      "effects": [{ "type": "DROP_SHADOW", "radius": 4, "offset": {"x":0,"y":2} }],
      "characters": "文本内容",
      "fontSize": 16,
      "fontName": {"family": "SourceHanSansCN", "style": "Regular"},
      "fontWeight": 400,
      "lineHeight": {"unit": "PIXELS", "value": 24},
      "children": [ ... ]
    }
  ],
  "styles": {
    "paints": [{ "name": "Primary", "paints": [...] }],
    "texts": [{ "name": "Heading 1", "fontSize": 32, "fontName": {...} }],
    "effects": [{ "name": "Shadow", "effects": [...] }]
  }
}
```

### 节点类型 → 前端元素映射

| 设计类型 | 前端元素 | 说明 |
|---------|---------|------|
| FRAME | `<div>` | 容器，带 Auto Layout 时转为 Flex 容器 |
| GROUP | `<div>` | 分组容器 |
| RECTANGLE | `<div>` / `<img>` | 矩形区域或图片占位 |
| TEXT | `<p>` / `<span>` / `<h1~h6>` | 文本（字号决定层级） |
| ELLIPSE | `<div>` (border-radius:50%) | 圆形 |
| LINE | `<hr>` / `<div>` | 分割线 |
| COMPONENT | 可复用组件 | 设计组件，前端对应独立组件 |
| INSTANCE | 组件实例 | 引用已定义的组件 |
| VECTOR | `<svg>` / `<i>` | 矢量图标 |

### Auto Layout → CSS Flexbox 转换规则

| 设计属性 | CSS 属性 |
|---------|---------|
| layoutMode: HORIZONTAL | `display: flex; flex-direction: row` |
| layoutMode: VERTICAL | `display: flex; flex-direction: column` |
| primaryAxisAlignItems | `justify-content` |
| counterAxisAlignItems | `align-items` |
| paddingLeft/Right/Top/Bottom | `padding` |
| itemSpacing | `gap` |
| layoutGrow | `flex-grow` |
| 无 layoutMode | `position: absolute; left/top` |

---

## 桥接服务（可选）

插件支持将数据发送到本地 HTTP 服务自动保存，适合频繁导出的场景。

### 启动桥接服务

```bash
python3 server/bridge_server.py
```

服务在 `http://localhost:19999` 监听，插件会自动将数据 POST 到 `/api/design-data`，服务端自动保存到 `exports/` 目录。

### API 说明

```bash
# 健康检查
curl http://localhost:19999/

# 手动发送设计数据
curl -X POST http://localhost:19999/api/design-data \
  -H "Content-Type: application/json" \
  -d @your-design-export.json
```

---

## FAQ

### 插件不显示/无法运行？

- 检查是否在 js.design 中打开了设计文件（不是在首页）
- 检查插件是否为最新版本
- 尝试重新加载插件：开发者模式 → 刷新

### 导出选中节点提示错误？

- 确保在画布上选中了节点（单击选择）
- 如果提示 `Cannot unwrap symbol`，请更新到最新版本（已修复）

### 导出的 JSON 太大？

- 优先使用「导出选中节点」只导出需要的部分
- 复杂的页面可能产生数 MB 的 JSON，属于正常情况

### 如何在其他工具中使用数据？

导出的 JSON 是标准的结构化数据，可以：
- 用 Python/Node.js 脚本二次处理
- 导入到其他设计工具
- 作为自动化流水线的输入

---

## 开发

### 目录结构

```
plugin/
├── manifest.json    # 插件清单 — 修改 name/id/api 版本
├── code.js          # 数据提取逻辑 — 修改 extractNode 支持更多属性
└── ui.html          # UI 界面 — 修改样式/按钮/导出方式
```

### 修改提示

1. **添加新的属性提取**：在 `code.js` 的 `extractNode()` 函数中添加
2. **修改 UI 样式**：编辑 `ui.html` 中的 CSS
3. **修改导出格式**：编辑 `code.js` 中的 `extractPage()` 和消息处理部分

---

## License

MIT
