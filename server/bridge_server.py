"""
即时设计 Design Data Exporter - 桥接服务
接收插件发送的设计数据，保存为 JSON 文件到本地。

使用方法:
  python3 bridge_server.py

启动后在 http://localhost:19999 监听，
插件会自动将导出的设计数据 POST 到此服务。
"""

import http.server
import json
import os
import sys
import time
from datetime import datetime

PORT = 19999
OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "exports")


class DesignDataHandler(http.server.BaseHTTPRequestHandler):

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_POST(self):
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length)

        try:
            data = json.loads(body)
        except json.JSONDecodeError as e:
            self._respond(400, {"error": f"JSON 解析失败: {e}"})
            return

        # 确保导出目录存在
        os.makedirs(OUTPUT_DIR, exist_ok=True)

        # 生成文件名
        page_name = "design"
        if "pages" in data and len(data["pages"]) > 0:
            page_name = data["pages"][0].get("name", "design")
        elif "selection" in data and len(data["selection"]) > 0:
            page_name = data["selection"][0].get("name", "selection")

        # 清理文件名
        safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in page_name)[:30]
        timestamp = datetime.now().strftime("%Y-%m-%d_%H%M%S")
        filename = f"design_export_{safe_name}_{timestamp}.json"
        filepath = os.path.join(OUTPUT_DIR, filename)

        # 保存文件
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)

        node_count = self._count_nodes(data)
        file_size = os.path.getsize(filepath)

        self._respond(200, {
            "success": True,
            "filename": filename,
            "path": filepath,
            "nodeCount": node_count,
            "fileSize": file_size,
            "message": f"设计数据已保存: {filename} (节点数: {node_count}, 大小: {self._format_size(file_size)})"
        })

        print(f"[{timestamp}] ✓ 已保存: {filename} ({node_count} 节点, {self._format_size(file_size)})")

    def do_GET(self):
        """健康检查"""
        self._respond(200, {
            "status": "running",
            "port": PORT,
            "outputDir": OUTPUT_DIR,
            "message": "Design Data Exporter 桥接服务运行中"
        })

    def _respond(self, status, data):
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode("utf-8"))

    def _count_nodes(self, data):
        def count(obj):
            n = 1
            if isinstance(obj, dict):
                for key, val in obj.items():
                    if key in ("children", "pages", "selection") and isinstance(val, list):
                        for child in val:
                            n += count(child)
            return n
        return count(data)

    def _format_size(self, bytes_val):
        if bytes_val < 1024:
            return f"{bytes_val}B"
        elif bytes_val < 1024 * 1024:
            return f"{bytes_val / 1024:.1f}KB"
        else:
            return f"{bytes_val / 1024 / 1024:.1f}MB"

    def log_message(self, format, *args):
        """静默日志，只记录错误"""
        if args[0].startswith("POST") or args[0].startswith("GET"):
            return
        super().log_message(format, *args)


def main():
    print("=" * 50)
    print("  即时设计 Design Data Exporter - 桥接服务")
    print("=" * 50)
    print(f"  监听端口: http://localhost:{PORT}")
    print(f"  保存目录: {OUTPUT_DIR}")
    print(f"  API 地址: http://localhost:{PORT}/api/design-data")
    print()
    print("  启动成功！插件发送的设计数据将自动保存。")
    print("  按 Ctrl+C 停止服务")
    print("=" * 50)

    server = http.server.HTTPServer(("0.0.0.0", PORT), DesignDataHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n服务已停止")
        server.server_close()


if __name__ == "__main__":
    main()
