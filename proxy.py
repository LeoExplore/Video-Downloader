#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import http.server
import socketserver
import urllib.request
import urllib.parse
import json
from urllib.parse import urlparse, parse_qs

class ProxyHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        # 解析请求路径
        parsed_path = urlparse(self.path)
        
        # 如果是代理API请求
        if parsed_path.path == '/api/proxy':
            self.handle_proxy_request()
        elif self.path.startswith('/download/'):
            self.handle_video_download()
        else:
            # 处理静态文件请求
            super().do_GET()
    
    def handle_proxy_request(self):
        try:
            # 解析查询参数
            parsed_path = urlparse(self.path)
            query_params = parse_qs(parsed_path.query)
            
            # 获取目标链接
            if 'link' not in query_params:
                self.send_error_response('缺少link参数')
                return
            
            link = query_params['link'][0]
            
            # 构建目标API URL
            api_url = f"https://api.guijianpan.com/waterRemoveDetail/xxmQsyByAk?ak=63039706012c424f86e48d84fb7fdfa6&link={urllib.parse.quote(link)}"
            
            # 发起请求，添加更多请求头来绕过防盗链保护
            req = urllib.request.Request(api_url)
            req.add_header('User-Agent', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36')
            req.add_header('Accept', 'application/json, text/plain, */*')
            req.add_header('Accept-Language', 'zh-CN,zh;q=0.9,en;q=0.8')
            req.add_header('Accept-Encoding', 'gzip, deflate, br')
            req.add_header('Connection', 'keep-alive')
            req.add_header('Referer', 'https://www.douyin.com/')
            req.add_header('Origin', 'https://www.douyin.com')
            req.add_header('Sec-Fetch-Dest', 'empty')
            req.add_header('Sec-Fetch-Mode', 'cors')
            req.add_header('Sec-Fetch-Site', 'cross-site')
            
            with urllib.request.urlopen(req, timeout=30) as response:
                data = response.read().decode('utf-8')
                
                # 设置响应头
                self.send_response(200)
                self.send_header('Content-Type', 'application/json; charset=utf-8')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
                self.send_header('Access-Control-Allow-Headers', 'Content-Type')
                self.end_headers()
                
                # 发送响应数据
                self.wfile.write(data.encode('utf-8'))
                
        except Exception as e:
            print(f"代理请求失败: {e}")
            self.send_error_response(f'代理请求失败: {str(e)}')
    
    def handle_video_download(self):
        """处理视频文件下载代理"""
        try:
            # 解析URL参数
            parsed_url = urllib.parse.urlparse(self.path)
            query_params = urllib.parse.parse_qs(parsed_url.query)
            
            if 'url' not in query_params:
                self.send_response(400)
                self.end_headers()
                self.wfile.write(b'Missing url parameter')
                return
            
            video_url = query_params['url'][0]
            print(f"代理下载视频: {video_url}")
            
            # 设置请求头，模拟真实浏览器访问抖音视频
            headers = {
                'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1',
                'Accept': '*/*',
                'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
                'Accept-Encoding': 'identity',
                'Connection': 'keep-alive',
                'Referer': 'https://www.douyin.com/',
                'Origin': 'https://www.douyin.com',
                'Sec-Fetch-Dest': 'video',
                'Sec-Fetch-Mode': 'cors',
                'Sec-Fetch-Site': 'cross-site',
                'Range': 'bytes=0-'
            }
            
            # 创建请求
            req = urllib.request.Request(video_url)
            for key, value in headers.items():
                req.add_header(key, value)
            
            # 发起请求
            with urllib.request.urlopen(req, timeout=60) as response:
                # 设置响应头
                self.send_response(200)
                content_type = response.headers.get('Content-Type', 'video/mp4')
                content_length = response.headers.get('Content-Length')
                
                self.send_header('Content-Type', content_type)
                if content_length:
                    self.send_header('Content-Length', content_length)
                self.send_header('Access-Control-Allow-Origin', '*')
                self.send_header('Content-Disposition', 'attachment; filename="video.mp4"')
                self.end_headers()
                
                # 流式传输视频数据
                while True:
                    chunk = response.read(8192)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    
        except Exception as e:
            print(f"视频下载代理错误: {e}")
            self.send_response(500)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(f"Download error: {str(e)}".encode())
    
    def send_error_response(self, message):
        error_data = {
            'code': '500',
            'msg': message,
            'content': None
        }
        
        self.send_response(500)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        
        self.wfile.write(json.dumps(error_data, ensure_ascii=False).encode('utf-8'))
    
    def do_OPTIONS(self):
        # 处理预检请求
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

if __name__ == '__main__':
    PORT = 8000
    
    with socketserver.TCPServer(("", PORT), ProxyHandler) as httpd:
        print(f"代理服务器运行在 http://localhost:{PORT}")
        print("按 Ctrl+C 停止服务器")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n服务器已停止")
            httpd.shutdown()