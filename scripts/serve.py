"""개발용 서버. 고친 화면이 바로 보이도록 브라우저가 파일을 기억하지 않게 한다."""
import http.server, functools, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

folder, port = sys.argv[1], int(sys.argv[2])
http.server.ThreadingHTTPServer.request_queue_size = 128  # 파일을 한꺼번에 받아도 연결이 끊기지 않게
http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(NoCache, directory=folder)).serve_forever()
