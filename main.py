"""
日历清单 - 后端服务
提供 RSA 加密的用户持久化、静态文件托管、Session 有效期管理
启动: python main.py (默认端口 8000)
"""
import json
import os
import sys
import time
import base64
import uuid
import zipfile
import threading
from datetime import datetime, date

# Windows 控制台 UTF-8 编码适配
if sys.platform == "win32":
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8", errors="replace")
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.backends import default_backend

PORT = 8000
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
TODO_DIR = os.path.join(DATA_DIR, "todos")
USER_FILE = os.path.join(DATA_DIR, "user.json")
SESSION_FILE = os.path.join(DATA_DIR, "sessions.json")
PRIVATE_KEY_FILE = os.path.join(DATA_DIR, "private.pem")
PUBLIC_KEY_FILE = os.path.join(DATA_DIR, "public.pem")
DEFAULT_ADMIN = "admin"
DEFAULT_PASS = "admin"
DEFAULT_SLOGAN = "把每天当成末日来相待！"
MAX_TODO_TEXT_LEN = 200
MAX_TODOS_PER_DAY = 100

# 登录有效期（小时），可通过环境变量 SESSION_EXPIRY_HOURS 覆盖
SESSION_EXPIRY_HOURS = float(os.environ.get("SESSION_EXPIRY_HOURS", "4"))

# 返回给客户端的登录失效错误码
SESSION_EXPIRED_ERROR = "SESSION_EXPIRED"

PUBLIC_KEY: rsa.RSAPublicKey = None
PRIVATE_KEY: rsa.RSAPrivateKey = None

# ─── 日志模块（AOP 风格，自动按日切分/压缩）─────────────────

LOG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "log")
_log_date_str = ""       # 当前日志文件对应的日期，空表示未初始化
_log_lock = threading.Lock()


def _today_str() -> str:
    """返回当天日期字符串，如 20260724"""
    return datetime.now().strftime("%Y%m%d")


def _log_path(date_str: str = None) -> str:
    if date_str is None:
        date_str = _today_str()
    return os.path.join(LOG_DIR, "app-%s.log" % date_str)


# ── 日志文件压缩 & 轮转 ──

def _compress_log_file(date_str: str):
    """将指定日期的 .log 文件压缩为 .zip，成功后删除源 .log 文件"""
    log_file = _log_path(date_str)
    zip_file = log_file.replace(".log", ".zip")

    if not os.path.exists(log_file):
        return

    try:
        with zipfile.ZipFile(zip_file, "w", zipfile.ZIP_DEFLATED) as zf:
            zf.write(log_file, os.path.basename(log_file))
        # 压缩成功才删除源文件
        os.remove(log_file)
        print("[LOG] 已归档 %s → %s" % (log_file, zip_file))
    except Exception as e:
        print("[LOG] 压缩失败 %s: %s" % (log_file, e))


def compress_historical_logs():
    """启动时扫描 log/ 目录，压缩所有非今日的 .log 文件"""
    os.makedirs(LOG_DIR, exist_ok=True)
    today = _today_str()

    try:
        for name in os.listdir(LOG_DIR):
            if not name.endswith(".log") or not name.startswith("app-"):
                continue
            # 提取日期部分: app-YYYYMMDD.log → YYYYMMDD
            date_part = name[4:-4]
            if len(date_part) != 8 or not date_part.isdigit():
                continue
            if date_part >= today:
                continue
            _compress_log_file(date_part)
    except OSError as e:
        print("[LOG] 扫描历史日志时出错: %s" % e)


def _rotate_log_if_needed():
    """
    线程安全地检查是否需要日志轮转（跨天）。
    若跨天则压缩昨日日志并更新 _log_date_str 为今日。
    """
    global _log_date_str
    today = _today_str()
    with _log_lock:
        if _log_date_str and _log_date_str != today:
            old_date = _log_date_str
            _log_date_str = today
            # 在锁外做耗时的压缩，但先将日期指针推进以免重复触发
            _compress_log_file(old_date)
        elif not _log_date_str:
            _log_date_str = today


def _background_log_rotation():
    """后台线程：每隔 60 秒检查一次是否需要零点轮转"""
    while True:
        time.sleep(60)
        try:
            _rotate_log_if_needed()
        except Exception as e:
            print("[LOG] 轮转线程异常: %s" % e)


# ── AOP 日志记录 ──

_SENSITIVE_FIELDS = {"password", "oldpassword", "newpassword"}


def log_api(method: str, path: str, request_data, response_data):
    """
    记录一次 API 调用的输入和输出到日志文件。
    自动处理日志文件按日切换。
    敏感字段（密码等）显示为 ***。
    """
    _rotate_log_if_needed()
    os.makedirs(LOG_DIR, exist_ok=True)

    # 屏蔽敏感字段
    safe_input = {}
    if isinstance(request_data, dict):
        for k, v in request_data.items():
            safe_input[k] = "***" if k.lower() in _SENSITIVE_FIELDS else v
    elif request_data is not None:
        safe_input = {"_raw": str(request_data)[:500]}

    entry = {
        "time": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "method": method,
        "path": path,
        "input": safe_input,
        "output": response_data,
    }

    try:
        with open(_log_path(_log_date_str), "a", encoding="utf-8") as f:
            f.write(json.dumps(entry, ensure_ascii=False) + "\n")
    except Exception as e:
        print("[LOG] 写入日志失败: %s" % e)


# ─── RSA 密钥管理 ──────────────────────────────────────────────

def ensure_rsa_keys():
    """若不存在则生成 RSA-2048 密钥对并持久化"""
    global PUBLIC_KEY, PRIVATE_KEY

    if os.path.exists(PRIVATE_KEY_FILE) and os.path.exists(PUBLIC_KEY_FILE):
        with open(PRIVATE_KEY_FILE, "rb") as f:
            PRIVATE_KEY = serialization.load_pem_private_key(
                f.read(), password=None, backend=default_backend()
            )
        with open(PUBLIC_KEY_FILE, "rb") as f:
            PUBLIC_KEY = serialization.load_pem_public_key(
                f.read(), backend=default_backend()
            )
    else:
        PRIVATE_KEY = rsa.generate_private_key(
            public_exponent=65537, key_size=2048, backend=default_backend()
        )
        PUBLIC_KEY = PRIVATE_KEY.public_key()

        os.makedirs(DATA_DIR, exist_ok=True)
        with open(PRIVATE_KEY_FILE, "wb") as f:
            f.write(
                PRIVATE_KEY.private_bytes(
                    encoding=serialization.Encoding.PEM,
                    format=serialization.PrivateFormat.PKCS8,
                    encryption_algorithm=serialization.NoEncryption(),
                )
            )
        with open(PUBLIC_KEY_FILE, "wb") as f:
            f.write(
                PUBLIC_KEY.public_bytes(
                    encoding=serialization.Encoding.PEM,
                    format=serialization.PublicFormat.SubjectPublicKeyInfo,
                )
            )
        print("[INIT] RSA 密钥对已生成 → data/public.pem, data/private.pem")


# ─── RSA 加密 / 解密 ───────────────────────────────────────────

def rsa_encrypt(plaintext: str) -> str:
    """用公钥加密明文，返回 base64 字符串"""
    encrypted = PUBLIC_KEY.encrypt(
        plaintext.encode("utf-8"),
        padding.OAEP(
            mgf=padding.MGF1(algorithm=hashes.SHA256()),
            algorithm=hashes.SHA256(),
            label=None,
        ),
    )
    return base64.b64encode(encrypted).decode("ascii")


def rsa_decrypt(ciphertext_b64: str) -> str:
    """用私钥解密 base64 密文，返回明文字符串"""
    raw = base64.b64decode(ciphertext_b64)
    decrypted = PRIVATE_KEY.decrypt(
        raw,
        padding.OAEP(
            mgf=padding.MGF1(algorithm=hashes.SHA256()),
            algorithm=hashes.SHA256(),
            label=None,
        ),
    )
    return decrypted.decode("utf-8")


# ─── Session 管理 ──────────────────────────────────────────────

def read_sessions() -> dict:
    """读取 session 文件"""
    if not os.path.exists(SESSION_FILE):
        return {}
    try:
        with open(SESSION_FILE, "r", encoding="utf-8") as f:
            data = json.load(f)
        return data if isinstance(data, dict) else {}
    except (json.JSONDecodeError, OSError):
        return {}


def write_sessions(sessions: dict):
    """写入 session 文件"""
    os.makedirs(DATA_DIR, exist_ok=True)
    with open(SESSION_FILE, "w", encoding="utf-8") as f:
        json.dump(sessions, f, ensure_ascii=False, indent=2)


def create_session(username: str) -> str:
    """为用户创建新 session，返回 session_token"""
    sessions = read_sessions()
    token = uuid.uuid4().hex
    now = time.time()
    sessions[token] = {
        "username": username,
        "createdAt": now,
        "lastActivity": now,
    }
    write_sessions(sessions)
    return token


def validate_session(token: str):
    """
    校验 session 是否有效。
    返回 (is_valid: bool, user_info: dict | None)
    - 有效：同时更新 lastActivity
    - 无效（过期/不存在）：删除过期 session 记录
    """
    if not token:
        return False, None
    sessions = read_sessions()
    session = sessions.get(token)
    if not session:
        return False, None
    now = time.time()
    expiry_seconds = SESSION_EXPIRY_HOURS * 3600
    if now - session.get("lastActivity", 0) > expiry_seconds:
        # 过期，删除 session
        del sessions[token]
        write_sessions(sessions)
        return False, None
    # 有效，更新 lastActivity
    session["lastActivity"] = now
    sessions[token] = session
    write_sessions(sessions)
    return True, session


def destroy_session(token: str):
    """销毁指定 session（用户主动登出时调用）"""
    if not token:
        return
    sessions = read_sessions()
    sessions.pop(token, None)
    write_sessions(sessions)


# ─── 用户 JSON 持久化 ──────────────────────────────────────────

def read_users() -> dict:
    if not os.path.exists(USER_FILE):
        return {}
    with open(USER_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def write_users(users: dict):
    os.makedirs(DATA_DIR, exist_ok=True)
    with open(USER_FILE, "w", encoding="utf-8") as f:
        json.dump(users, f, ensure_ascii=False, indent=2)


def ensure_default_admin():
    """首次运行时用 RSA 加密 admin/admin 写入 user.json，并补齐 slogan"""
    users = read_users()

    # 确保默认用户存在
    existing = users.get(DEFAULT_ADMIN, {})
    if DEFAULT_ADMIN not in users or existing.get("password", "") == "<PLACEHOLDER>":
        now_ms = int(time.time() * 1000)
        users[DEFAULT_ADMIN] = {
            "password": rsa_encrypt(DEFAULT_PASS),
            "createdAt": now_ms,
            "slogan": DEFAULT_SLOGAN,
        }
        print(f"[INIT] 默认用户 {DEFAULT_ADMIN} 已创建")

    # 修复已有用户：无 slogan 字段则补齐默认值
    modified = False
    for username, info in users.items():
        if isinstance(info, dict) and "slogan" not in info:
            info["slogan"] = DEFAULT_SLOGAN
            modified = True
    if modified:
        write_users(users)
        print("[INIT] 已为已有用户补齐默认 slogan")


# ─── Todo 持久化 ───────────────────────────────────────────────

def _todo_file_path(user_id: str) -> str:
    """根据 userId 生成 todo 文件路径，防止路径穿越"""
    safe = "".join(c for c in user_id if c.isalnum() or c in "_-.")
    if not safe:
        safe = "unknown"
    return os.path.join(TODO_DIR, f"{safe}.json")


def _load_raw_todos(user_id: str) -> dict:
    """读取原始 todos 对象 {dateKey: {todos: [...]}}，不做过滤与清洗"""
    filepath = _todo_file_path(user_id)
    if not os.path.exists(filepath):
        return {}
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            raw = json.load(f)
        if not isinstance(raw, dict):
            return {}
        raw_todos = raw.get("todos")
        if not isinstance(raw_todos, dict):
            return {}
        return raw_todos
    except (json.JSONDecodeError, OSError):
        return {}


def _clean_day_todos(day_data):
    """清洗单天的 todos，返回 {"todos": [...]} 或 None"""
    if not isinstance(day_data, dict):
        return None
    todos = day_data.get("todos")
    if not isinstance(todos, list):
        return None
    clean = []
    for t in todos:
        if not isinstance(t, dict):
            continue
        text = str(t.get("text", "")).strip()
        if not text:
            continue
        clean.append({
            "id": str(t.get("id", "")),
            "text": text[:MAX_TODO_TEXT_LEN],
            "done": bool(t.get("done", False)),
            "createdAt": int(t.get("createdAt", 0)) or 0,
        })
    if clean:
        return {"todos": clean}
    return None


def read_todos(user_id: str, start_at: str = None, end_at: str = None) -> dict:
    """读取用户 todo 数据，支持按日期范围过滤"""
    raw_todos = _load_raw_todos(user_id)
    result = {}
    for date_key, day_data in raw_todos.items():
        if not isinstance(date_key, str):
            continue
        if start_at and date_key < start_at:
            continue
        if end_at and date_key > end_at:
            continue
        cleaned = _clean_day_todos(day_data)
        if cleaned:
            result[date_key] = cleaned
    return result


def write_todos(user_id: str, todos_data: dict) -> bool:
    """合并写入：保留文件中已有数据，仅更新传入的日期"""
    existing = _load_raw_todos(user_id)
    for date_key, day_data in todos_data.items():
        if isinstance(day_data, dict) and day_data.get("todos"):
            existing[date_key] = day_data
        else:
            existing.pop(date_key, None)

    limited = {}
    for date_key in sorted(existing.keys()):
        cleaned = _clean_day_todos(existing[date_key])
        if cleaned:
            limited[date_key] = cleaned

    try:
        os.makedirs(TODO_DIR, exist_ok=True)
        filepath = _todo_file_path(user_id)
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump({
                "userId": user_id,
                "todos": limited,
                "updatedAt": int(time.time() * 1000),
            }, f, ensure_ascii=False, indent=2)
        return True
    except OSError as e:
        print(f"[TODO] 写入失败 userId={user_id}: {e}")
        return False


# ─── 通用鉴权拦截器 ──────────────────────────────────────────

def check_session_auth(handler) -> tuple:
    """
    从请求头 Authorization: Bearer <token> 中提取并校验 session。
    返回 (is_valid: bool, username: str | None)。
    校验失败时自动向客户端写入 401 错误响应。
    """
    auth_header = handler.headers.get("Authorization", "")
    token = ""
    if auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
    valid, session_info = validate_session(token)
    if not valid:
        send_json(handler, 401,
                  {"ok": False, "error": SESSION_EXPIRED_ERROR,
                   "message": "登录已失效，请重新登录"})
        return False, None
    return True, session_info.get("username", "")


# ─── API 处理 ──────────────────────────────────────────────────

def api_get_todos(params: dict) -> dict:
    """GET /api/todos?userId=xxx&startAt=2026-07-20&endAt=2026-07-26"""
    user_id = (params.get("userId") or [""])[0].strip()
    start_at = (params.get("startAt") or [None])[0]
    end_at = (params.get("endAt") or [None])[0]

    if start_at and not isinstance(start_at, str):
        start_at = None
    if end_at and not isinstance(end_at, str):
        end_at = None
    if not user_id:
        return {"ok": False, "error": "缺少 userId 参数"}
    todos = read_todos(user_id, start_at, end_at)
    return {"ok": True, "data": {"userId": user_id, "todos": todos}}


def api_save_todos(data: dict) -> dict:
    """POST /api/todos  {userId, todos}"""
    user_id = (data.get("userId") or "").strip()
    todos_data = data.get("todos")

    if not user_id:
        return {"ok": False, "error": "缺少 userId"}
    if not isinstance(todos_data, dict):
        return {"ok": False, "error": "todos 格式无效，应为对象"}
    ok = write_todos(user_id, todos_data)
    if not ok:
        return {"ok": False, "error": "写入文件失败"}
    return {"ok": True}


def api_register(data: dict) -> dict:
    username = (data.get("username") or "").strip()
    encrypted_password = (data.get("password") or "")

    if not username or not encrypted_password:
        return {"ok": False, "error": "用户名和密码不能为空"}

    users = read_users()
    if username in users:
        return {"ok": False, "error": "该用户名已被注册"}

    # 解密客户端 RSA 加密的密码，再 RSA 加密后存储
    try:
        plain = rsa_decrypt(encrypted_password)
    except Exception:
        return {"ok": False, "error": "密码解密失败，请确认使用正确的公钥"}

    users[username] = {
        "password": rsa_encrypt(plain),
        "createdAt": int(time.time() * 1000),
        "slogan": DEFAULT_SLOGAN,
    }
    write_users(users)

    # 注册成功后自动创建 session
    token = create_session(username)
    return {"ok": True, "username": username, "session_token": token,
            "slogan": DEFAULT_SLOGAN,
            "expiry_hours": SESSION_EXPIRY_HOURS}


def api_login(data: dict) -> dict:
    username = (data.get("username") or "").strip()
    encrypted_password = (data.get("password") or "")

    if not username or not encrypted_password:
        return {"ok": False, "error": "请输入用户名和密码"}

    users = read_users()
    user = users.get(username)
    if not user:
        return {"ok": False, "error": "用户名不存在"}

    try:
        # 解密客户端传来的密码
        incoming_plain = rsa_decrypt(encrypted_password)
        # 解密存储的密码
        stored_plain = rsa_decrypt(user["password"])
    except Exception:
        return {"ok": False, "error": "密码解密失败，请重新注册"}

    if incoming_plain != stored_plain:
        return {"ok": False, "error": "密码错误"}

    # 登录成功，创建 session
    token = create_session(username)
    slogan = user.get("slogan", DEFAULT_SLOGAN)
    return {"ok": True, "username": username, "slogan": slogan,
            "session_token": token, "expiry_hours": SESSION_EXPIRY_HOURS}


def api_change_password(data: dict) -> dict:
    username = (data.get("username") or "").strip()
    encrypted_old = (data.get("oldPassword") or "")
    encrypted_new = (data.get("newPassword") or "")

    if not username or not encrypted_old or not encrypted_new:
        return {"ok": False, "error": "请填写完整信息"}

    users = read_users()
    user = users.get(username)
    if not user:
        return {"ok": False, "error": "用户不存在"}

    try:
        # 解密客户端传来的新旧密码
        old_plain = rsa_decrypt(encrypted_old)
        new_plain = rsa_decrypt(encrypted_new)
        # 解密存储的密码进行比对
        stored_plain = rsa_decrypt(user["password"])
    except Exception:
        return {"ok": False, "error": "密码解密失败"}

    if old_plain != stored_plain:
        return {"ok": False, "error": "旧密码错误"}

    user["password"] = rsa_encrypt(new_plain)
    users[username] = user
    write_users(users)
    return {"ok": True}


def api_public_key() -> dict:
    """GET /api/public-key 返回 PEM 格式公钥"""
    pem = PUBLIC_KEY.public_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PublicFormat.SubjectPublicKeyInfo,
    ).decode("ascii")
    return {"ok": True, "key": pem}


def api_slogan(data: dict) -> dict:
    """POST /api/slogan 写入 slogan"""
    username = (data.get("username") or "").strip()
    slogan = (data.get("slogan") or "").strip()

    if not username:
        return {"ok": False, "error": "缺少 username 参数"}
    if not slogan:
        return {"ok": False, "error": "slogan 不能为空"}
    # 截断过长内容
    slogan = slogan[:128]
    users = read_users()
    user = users.get(username)
    if not user:
        return {"ok": False, "error": "用户不存在"}
    user["slogan"] = slogan
    write_users(users)
    return {"ok": True, "slogan": slogan}


def api_get_slogan(params: dict) -> dict:
    """GET /api/slogan?username=xxx 读取 slogan"""
    username = (params.get("username") or [""])[0].strip()

    if not username:
        return {"ok": False, "error": "缺少 username 参数"}
    users = read_users()
    user = users.get(username)
    if not user:
        return {"ok": False, "error": "用户不存在"}
    slogan = user.get("slogan", DEFAULT_SLOGAN)
    return {"ok": True, "slogan": slogan}


def send_json(handler, status: int, data: dict):
    body = json.dumps(data, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(body)))
    handler.send_header("Access-Control-Allow-Origin", "*")
    handler.end_headers()
    handler.wfile.write(body)


def api_logout(data: dict, handler=None) -> dict:
    """POST /api/logout 销毁 session（从 Authorization header 读取 token）"""
    token = ""
    if handler:
        auth_header = handler.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()
    # 兼容旧方式：从 body 中读取
    if not token:
        token = (data.get("session_token") or "").strip()
    destroy_session(token)
    return {"ok": True}


# ─── 静态文件 + API 路由 ───────────────────────────────────────

class RequestHandler(SimpleHTTPRequestHandler):
    def do_OPTIONS(self):
        """处理 CORS 预检"""
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def do_POST(self):
        path = urlparse(self.path).path
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length) if length > 0 else b"{}"

        try:
            data = json.loads(body) if body else {}
        except json.JSONDecodeError:
            send_json(self, 400, {"ok": False, "error": "无效的 JSON"})
            return

        # 注册、登录、登出不需要 token 校验
        NO_AUTH_POST = {"/api/register", "/api/login", "/api/logout"}
        if path not in NO_AUTH_POST:
            ok, _ = check_session_auth(self)
            if not ok:
                return

        routes = {
            "/api/register": api_register,
            "/api/login": api_login,
            "/api/logout": api_logout,
            "/api/change-password": api_change_password,
            "/api/todos": api_save_todos,
            "/api/slogan": api_slogan,
        }

        handler = routes.get(path)
        if handler:
            if path == "/api/logout":
                result = handler(data, self)
            else:
                result = handler(data)
            log_api("POST", path, data, result)
            send_json(self, 200, result)
        else:
            result = {"ok": False, "error": "接口不存在"}
            log_api("POST", path, data, result)
            send_json(self, 404, result)

    def do_GET(self):
        """处理 GET：API 路由走 JSON，其余走静态文件"""
        parsed = urlparse(self.path)
        path = parsed.path
        params = parse_qs(parsed.query)

        if path == "/api/health":
            result = {"ok": True, "status": "running"}
            log_api("GET", path, dict(params), result)
            send_json(self, 200, result)
            return

        if path == "/api/public-key":
            result = api_public_key()
            log_api("GET", path, {}, result)
            send_json(self, 200, result)
            return

        # /api/todos、/api/slogan 需要 token 校验
        if path in ("/api/todos", "/api/slogan"):
            ok, _ = check_session_auth(self)
            if not ok:
                log_api("GET", path, dict(params),
                        {"ok": False, "error": SESSION_EXPIRED_ERROR,
                         "message": "登录已失效，请重新登录"})
                return

        if path == "/api/todos":
            result = api_get_todos(params)
            log_api("GET", path, dict(params), result)
            send_json(self, 200, result)
            return

        if path == "/api/slogan":
            result = api_get_slogan(params)
            log_api("GET", path, dict(params), result)
            send_json(self, 200, result)
            return

        # 其他请求：静态文件托管
        super().do_GET()

    def log_message(self, format, *args):
        # 精简日志: 只保留 POST API
        if "/api/" in str(args[0]):
            print(f"[API] {args[0]}")


# ─── 启动入口 ──────────────────────────────────────────────────

def main():
    print("=" * 50)
    print("  日历清单 - 后端服务")
    print("=" * 50)

    os.makedirs(DATA_DIR, exist_ok=True)
    ensure_rsa_keys()
    ensure_default_admin()

    # 启动时压缩历史未压缩的日志文件
    print("[LOG] 正在扫描历史日志...")
    compress_historical_logs()

    # 启动后台日志轮转线程（每 60 秒检测一次零点切换）
    rotation_thread = threading.Thread(
        target=_background_log_rotation, name="log-rotation", daemon=True
    )
    rotation_thread.start()

    server = HTTPServer(("0.0.0.0", PORT), RequestHandler)
    print(f"  服务已启动 -> http://localhost:{PORT}")
    print(f"  数据目录 -> {DATA_DIR}")
    print(f"  日志目录 -> {LOG_DIR}")
    print("  按 Ctrl+C 停止服务")
    print("=" * 50)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[EXIT] 服务已停止")
        server.server_close()


if __name__ == "__main__":
    main()
