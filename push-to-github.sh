#!/bin/bash
# ============================================================
# 一键推送到 GitHub
# 用法: bash push-to-github.sh
# ============================================================

set -e

REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
REMOTE="git@github.com:lzyAc/js-export-plugin.git"

echo "========================================"
echo "  推送 js-export-plugin 到 GitHub"
echo "========================================"
echo "目录: $REPO_DIR"
echo "远程: $REMOTE"
echo ""

cd "$REPO_DIR"

# 清理旧的 .git（如果存在且配置不对）
if [ -d ".git" ]; then
  CURRENT_REMOTE=$(git remote get-url origin 2>/dev/null || echo "")
  if [ "$CURRENT_REMOTE" != "$REMOTE" ]; then
    echo "→ 检测到旧的 .git 配置，重新初始化..."
    rm -rf .git
  fi
fi

# 初始化 git（如果需要）
if [ ! -d ".git" ]; then
  echo "→ 初始化 git 仓库..."
  git init
  git branch -m main
fi

# 添加所有文件
echo "→ 添加文件..."
git add -A

# 提交
echo "→ 提交..."
git -c user.email="lzy@example.com" -c user.name="lzyAc" \
  commit -m "feat: 即时设计设计数据导出插件 + Claude Skill

Design Data Exporter - 从即时设计(js.design)导出完整设计数据结构，
配合 Claude/Cowork 自动生成页面代码。

- plugin/: 即时设计插件，递归提取节点树、样式、布局、文本信息
- skill/: Claude Skill，分析设计数据并生成页面代码
- server/: 桥接服务，自动接收保存导出的设计数据
- example/: 设计数据示例文件" 2>/dev/null || echo "  (无新更改，使用已有提交)"

# 添加远程
echo "→ 配置远程仓库..."
git remote add origin "$REMOTE" 2>/dev/null || git remote set-url origin "$REMOTE"

# 推送
echo "→ 推送到 GitHub..."
git push -u origin main

echo ""
echo "========================================"
echo "  ✅ 推送成功！"
echo "  https://github.com/lzyAc/js-export-plugin"
echo "========================================"
