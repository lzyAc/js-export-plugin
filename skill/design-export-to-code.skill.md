# 即时设计数据导出 → 页面开发

从 即时设计 (js.design) 导出设计数据，分析后生成页面代码。

## 概述

本 Skill 使用 Design Data Exporter 插件从 即时设计中导出节点/页面设计数据（JSON 格式），分析设计结构，然后根据你的需求生成对应的页面代码（HTML/CSS/JS/React/Vue 等）。

## 工作流程

### Phase 1: 导出设计数据

#### 方式 A：手动导出（推荐，更稳定）
引导用户按以下步骤操作：

1. **打开 即时设计** → 进入目标设计文件
2. **运行插件**：
   - 菜单栏 → 插件 → Design Data Exporter
   - 或按快捷键打开插件面板
3. **选择导出方式**：
   - **导出当前页面** — 导出整个页面的所有节点
   - **导出选中节点** — 先在画布选中目标节点，再点此按钮
4. **保存文件**：
   - 点击 **"💾 保存到文件"**
   - 文件会自动下载，文件名格式：`design_export_{pageName}_{时间戳}.json`
   - 将文件放到电脑上能找到的位置（如桌面或项目文件夹）

#### 方式 B：Chrome 自动化导出（需 Chrome Controller 运行中）

如果 Chrome Controller 已连接，可以自动完成导出：

```bash
# 1. 检查连接
python3 /Users/liziyue/claude-chrome/chrome_controller/controller.py ping

# 2. 列出标签页，找到 js.design 页面
python3 /Users/liziyue/claude-chrome/chrome_controller/controller.py listTabs

# 3. 在 js.design 页面上运行插件、导出数据
# 如果找到 js.design 标签，激活它
python3 /Users/liziyue/claude-chrome/chrome_controller/controller.py activateTab tabId=<ID>
python3 /Users/liziyue/claude-chrome/chrome_controller/controller.py wait ms=2000
```

**自动导出流程（通过插件 UI）：**

1. 确保 js.design 页面已打开，且插件已安装
2. 通过 Chrome 打开插件面板 → 点击导出按钮
3. 等待数据提取完成 → 点击"保存到文件"
4. 文件保存到用户的下载目录

File naming for exported data: `design_export_{pageName}_{YYYY-MM-DD_HHmmss}.json`
- pageName 取页面名称的前 30 个字符（非法字符替换为 _）
- 时间戳为导出时的本地时间

### Phase 2: 读取并分析设计数据

用户提供导出的 JSON 文件后，读取并分析其结构：

```bash
cat <文件路径> | python3 -m json.tool
```

分析要点：
- 页面整体尺寸（width × height）
- 节点树结构层次
- 布局方式（Auto Layout / 绝对定位）
- 颜色/渐变/阴影等视觉 Token
- 字体、字号、字重等文本样式
- 组件/实例的使用情况
- 全局样式 Token（Paint/Text/Effect Styles）

### Phase 3: 收集需求

向用户提出以下问题（根据场景可选）：

1. **目标框架**：纯 HTML/CSS/JS？React？Vue？其他？
2. **响应式要求**：是否需要适配移动端/平板？
3. **交互需求**：是否有动画、过渡、交互效果需要实现？
4. **数据状态**：是否有动态数据加载、表单、列表等？
5. **输出形式**：单页面？组件库？完整项目？
6. **特殊要求**：是否有特别的性能要求、兼容性要求？

### Phase 4: 生成代码

根据设计数据分析结果和用户需求生成代码：

- **设计还原**：严格匹配节点位置(x/y)、尺寸(width/height)、颜色(fills)、圆角(cornerRadius)、阴影(effects)、字体(text)
- **布局结构**：将 Auto Layout 节点转化为 Flexbox，绝对定位节点用 position:absolute
- **样式提取**：提炼重复的颜色、字体为 CSS 变量或设计 Token
- **组件化**：将 INSTANCE/COMPONENT 节点提炼为可复用组件
- **命名保留**：节点的 name 用于生成有意义的 class/component 名称

## 设计数据 JSON 结构参考

```json
{
  "source": "jsdesign",
  "version": "1.0",
  "exportedAt": "ISO 时间戳",
  "pages": [{
    "id": "页面ID",
    "name": "页面名称",
    "width": 1440,
    "height": 1024,
    "children": [
      {
        "id": "节点ID",
        "name": "节点名称",
        "type": "FRAME|RECTANGLE|TEXT|COMPONENT|INSTANCE|GROUP|ELLIPSE|LINE|VECTOR",
        "visible": true,
        "locked": false,
        "opacity": 1,
        "x": 0, "y": 0,
        "width": 100, "height": 100,
        "rotation": 0,
        // 布局（Auto Layout 节点）
        "layoutMode": "HORIZONTAL|VERTICAL",
        "primaryAxisAlignItems": "MIN|CENTER|MAX|SPACE_BETWEEN",
        "counterAxisAlignItems": "MIN|CENTER|MAX",
        "paddingLeft/Right/Top/Bottom": 0,
        "itemSpacing": 8,
        "layoutGrow": 0,
        "layoutAlign": "MIN|MAX|STRETCH",
        // 圆角
        "cornerRadius": 8,
        "topLeftRadius": 8,
        // 填充
        "fills": [{
          "type": "SOLID|GRADIENT_LINEAR|GRADIENT_RADIAL|IMAGE",
          "color": {"r": 255, "g": 255, "b": 255, "a": 1},
          "hex": "#ffffff",
          "opacity": 1,
          "blendMode": "NORMAL"
        }],
        // 描边
        "strokes": [{"type": "SOLID", "color": {...}, "hex": "#eee"}],
        "strokeWeight": 1,
        "strokeAlign": "INSIDE|OUTSIDE|CENTER",
        // 效果
        "effects": [{"type": "DROP_SHADOW|INNER_SHADOW|LAYER_BLUR", "radius": 4, "color": {...}, "offset": {"x":0,"y":2}}],
        // 文本
        "characters": "Hello World",
        "fontSize": 16,
        "fontName": {"family": "Inter", "style": "Regular"},
        "fontWeight": 400,
        "textAlignHorizontal": "LEFT|CENTER|RIGHT",
        "textAlignVertical": "TOP|CENTER|BOTTOM",
        "letterSpacing": 0.5,
        "lineHeight": {"value": 24, "unit": "PIXELS"},
        // 子节点
        "children": [...]
      }
    ]
  }],
  "styles": {
    "paints": [{"name": "Primary", "paints": [...]}],
    "texts": [{"name": "Heading 1", "fontSize": 32, "fontName": {...}}],
    "effects": [{"name": "Card Shadow", "effects": [...]}]
  }
}
```

## 节点类型对应关系

| 设计节点类型 | 对应 HTML/CSS 元素 |
|------------|------------------|
| FRAME | `<div>` (常为 Flexbox 容器) |
| GROUP | `<div>` (容器) |
| RECTANGLE | `<div>` 或 `<img>` |
| TEXT | `<p>`, `<span>`, `<h1>`~`<h6>` |
| ELLIPSE | `<div>` (border-radius: 50%) |
| LINE | `<hr>` 或 `<div>` (border-bottom) |
| COMPONENT | 可复用组件 |
| INSTANCE | 组件引用实例 |

## 注意事项

1. **Chrome Controller 可能未连接** — 如果自动化方式不可用，引导用户手动操作
2. **文件名要清晰** — 导出文件名为 `design_export_{pageName}_{时间戳}.json`，易于识别
3. **设计数据可能很大** — 复杂页面可能导出数 MB 的 JSON，读取时注意截断或分段处理
4. **用户可能只需要部分节点** — 优先使用"导出选中节点"精简数据
5. **样式 Token 优先** — 先检查 styles 字段中的全局 Token，用于生成 CSS 变量
6. **先问需求再生成** — 不要默认使用某个框架，先问清楚用户需求
