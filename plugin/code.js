// ============================================================
// 即时设计 → 设计数据导出插件 v2
// Design Data Exporter
//
// 架构: Sandbox(提取数据) → postMessage → UI(网络/剪贴板)
// ============================================================

jsDesign.showUI(__html__, { width: 360, height: 320 });

// ========== 节点数据提取 ==========

function extractNode(node) {
  var data = {
    id: node.id,
    name: node.name,
    type: node.type,
    visible: node.visible,
    locked: node.locked,
    opacity: node.opacity,
    x: Math.round(node.x * 100) / 100,
    y: Math.round(node.y * 100) / 100,
    width: Math.round(node.width * 100) / 100,
    height: Math.round(node.height * 100) / 100,
    rotation: Math.round(node.rotation * 100) / 100,
  };

  if ('layoutMode' in node) {
    data.layoutMode = node.layoutMode;
    data.primaryAxisAlignItems = node.primaryAxisAlignItems;
    data.counterAxisAlignItems = node.counterAxisAlignItems;
    data.primaryAxisSizingMode = node.primaryAxisSizingMode;
    data.counterAxisSizingMode = node.counterAxisSizingMode;
    data.paddingLeft = node.paddingLeft;
    data.paddingRight = node.paddingRight;
    data.paddingTop = node.paddingTop;
    data.paddingBottom = node.paddingBottom;
    data.itemSpacing = node.itemSpacing;
    data.layoutGrow = node.layoutGrow;
    data.layoutAlign = node.layoutAlign;
  }

  if ('cornerRadius' in node && node.cornerRadius !== 0) {
    data.cornerRadius = node.cornerRadius;
    if ('topLeftRadius' in node) data.topLeftRadius = node.topLeftRadius;
    if ('topRightRadius' in node) data.topRightRadius = node.topRightRadius;
    if ('bottomLeftRadius' in node) data.bottomLeftRadius = node.bottomLeftRadius;
    if ('bottomRightRadius' in node) data.bottomRightRadius = node.bottomRightRadius;
  }

  if ('fills' in node && node.fills && node.fills.length > 0) {
    var visFills = [];
    for (var fi = 0; fi < node.fills.length; fi++) {
      if (node.fills[fi].visible !== false) visFills.push(node.fills[fi]);
    }
    if (visFills.length > 0) {
      data.fills = [];
      for (var fi2 = 0; fi2 < visFills.length; fi2++) {
        var f = visFills[fi2];
        var fill = { type: f.type, opacity: f.opacity || 1 };
        if (f.type === 'SOLID' && f.color) {
          fill.color = {
            r: Math.round(f.color.r * 255),
            g: Math.round(f.color.g * 255),
            b: Math.round(f.color.b * 255),
            a: Math.round((f.color.a || 1) * 100) / 100
          };
        }
        data.fills.push(fill);
      }
    }
  }

  if ('strokes' in node && node.strokes && node.strokes.length > 0) {
    data.strokes = [];
    for (var si = 0; si < node.strokes.length; si++) {
      var s = node.strokes[si];
      data.strokes.push({
        type: s.type,
        color: s.color ? { r: Math.round(s.color.r * 255), g: Math.round(s.color.g * 255), b: Math.round(s.color.b * 255) } : null,
        opacity: s.opacity || 1,
      });
    }
    data.strokeWeight = node.strokeWeight;
    data.strokeAlign = node.strokeAlign;
  }

  if ('effects' in node && node.effects && node.effects.length > 0) {
    data.effects = [];
    for (var ei = 0; ei < node.effects.length; ei++) {
      var e = node.effects[ei];
      if (e.visible === false) continue;
      var eff = { type: e.type, radius: e.radius };
      if (e.type === 'DROP_SHADOW' || e.type === 'INNER_SHADOW') {
        eff.color = { r: Math.round(e.color.r * 255), g: Math.round(e.color.g * 255), b: Math.round(e.color.b * 255), a: Math.round((e.color.a || 1) * 100) / 100 };
        eff.offset = { x: e.offset.x, y: e.offset.y };
        eff.spread = e.spread || 0;
      }
      data.effects.push(eff);
    }
  }

  if (node.type === 'TEXT') {
    data.characters = node.characters;
    data.fontSize = node.fontSize;
    data.fontName = node.fontName;
    data.fontWeight = node.fontWeight;
    data.textAlignHorizontal = node.textAlignHorizontal;
    data.textAlignVertical = node.textAlignVertical;
    data.letterSpacing = node.letterSpacing;
    data.lineHeight = node.lineHeight;
    data.textAutoResize = node.textAutoResize;
  }

  if ('children' in node && node.children && node.children.length > 0) {
    data.children = [];
    for (var ci = 0; ci < node.children.length; ci++) {
      data.children.push(extractNode(node.children[ci]));
    }
  }

  return data;
}

function countNodes(node) {
  var count = 1;
  if (node.children) {
    for (var i = 0; i < node.children.length; i++) {
      count += countNodes(node.children[i]);
    }
  }
  return count;
}

function extractPage() {
  var page = jsDesign.currentPage;
  var children = [];
  for (var i = 0; i < page.children.length; i++) {
    children.push(extractNode(page.children[i]));
  }
  return {
    source: 'jsdesign',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    pages: [{ id: page.id, name: page.name, width: page.width, height: page.height, children: children }]
  };
}

// ========== 安全序列化（移除 Symbol 等不可克隆的值） ==========

function safeSerialize(obj) {
  // JSON.stringify 会自动丢弃 Symbol 类型值，再用 JSON.parse 恢复为普通对象
  return JSON.parse(JSON.stringify(obj));
}

// ========== 消息处理 ==========

jsDesign.ui.onmessage = function(msg) {
  if (msg.type === 'export-current-page') {
    jsDesign.ui.postMessage({ type: 'status', text: '正在提取页面数据...' });
    try {
      var data = extractPage();
      var n = countNodes({ children: data.pages[0].children });
      jsDesign.ui.postMessage({ type: 'status', text: '已提取 ' + n + ' 个节点，正在发送到 UI...' });
      // 安全序列化后再发送，避免 Symbol 等不可克隆值导致 postMessage 失败
      jsDesign.ui.postMessage({
        type: 'design-data',
        data: safeSerialize(data),
        pageName: data.pages[0].name,
        nodeCount: n
      });
    } catch (e) {
      jsDesign.ui.postMessage({ type: 'error', text: '提取页面数据失败: ' + (e.message || e) });
    }
  }

  if (msg.type === 'export-selection') {
    try {
      var sel = jsDesign.currentPage.selection;
      if (sel.length === 0) {
        jsDesign.ui.postMessage({ type: 'error', text: '请先在画布上选中要导出的节点' });
        return;
      }
      var sdata = { source: 'jsdesign', version: '1.0', exportedAt: new Date().toISOString(), selection: [] };
      for (var i = 0; i < sel.length; i++) {
        sdata.selection.push(extractNode(sel[i]));
      }
      jsDesign.ui.postMessage({ type: 'status', text: '已提取 ' + sel.length + ' 个节点，正在发送到 UI...' });
      // 安全序列化后再发送
      jsDesign.ui.postMessage({
        type: 'design-data',
        data: safeSerialize(sdata),
        pageName: '选中节点',
        nodeCount: sel.length
      });
    } catch (e) {
      jsDesign.ui.postMessage({ type: 'error', text: '提取选中节点失败: ' + (e.message || e) });
    }
  }

  if (msg.type === 'close') jsDesign.closePlugin();
};
