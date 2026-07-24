var SESSION_KEY = "calendar-checklist:session";

// ── Session（仍使用 localStorage） ──────────────────────────

function readSession() {
  try {
    var session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (session && session.userId && session.username) return session;
    return null;
  } catch {
    return null;
  }
}

function writeSession(userId, username, slogan, sessionToken) {
  var data = { userId: userId, username: username };
  if (slogan) data.slogan = slogan;
  if (sessionToken) data.sessionToken = sessionToken;
  localStorage.setItem(SESSION_KEY, JSON.stringify(data));
}

function updateSessionSlogan(slogan) {
  var session = readSession();
  if (session) {
    session.slogan = slogan;
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

/** 获取当前 session_token */
function getSessionToken() {
  var session = readSession();
  return session ? session.sessionToken || "" : "";
}

// ── 登录失效处理 ────────────────────────────────────────────

var SESSION_EXPIRED_ERROR = "SESSION_EXPIRED";

/**
 * 统一处理 API 响应中的登录失效。
 * 返回 true 表示已处理（已失效并跳转），调用方应中断后续逻辑。
 */
function handleSessionExpired(res) {
  if (res && res.error === SESSION_EXPIRED_ERROR) {
    clearSession();
    location.href = "./login.html?expired=1";
    return true;
  }
  return false;
}

// ── 后端 API 封装 ───────────────────────────────────────────

const API_BASE = "/api";

async function apiPost(path, body) {
  var headers = { "Content-Type": "application/json" };
  var token = getSessionToken();
  if (token) headers["Authorization"] = "Bearer " + token;
  var res = await fetch(API_BASE + path, {
    method: "POST",
    headers: headers,
    body: JSON.stringify(body),
  });
  var data = await res.json();
  if (handleSessionExpired(data)) {
    throw new Error("SESSION_EXPIRED");
  }
  return data;
}

async function apiGet(path) {
  var headers = {};
  var token = getSessionToken();
  if (token) headers["Authorization"] = "Bearer " + token;
  var res = await fetch(API_BASE + path, { headers: headers });
  var data = await res.json();
  if (handleSessionExpired(data)) {
    throw new Error("SESSION_EXPIRED");
  }
  return data;
}

// ── RSA 客户端加密 ──────────────────────────────────────────

var _serverPublicKey = null;
var _fetchingKey = null;

/** 将 PEM 字符串转为 DER 二进制 */
function pemToBinary(pem) {
  var lines = pem.split("\n");
  var encoded = "";
  for (var i = 0; i < lines.length; i++) {
    if (lines[i].indexOf("-----BEGIN") === 0) continue;
    if (lines[i].indexOf("-----END") === 0) continue;
    encoded += lines[i].trim();
  }
  return base64ToArrayBuffer(encoded);
}

function base64ToArrayBuffer(b64) {
  var binary = atob(b64);
  var bytes = new Uint8Array(binary.length);
  for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function arrayBufferToBase64(buffer) {
  var bytes = new Uint8Array(buffer);
  var binary = "";
  for (var i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/** 获取并缓存服务端公钥（CryptoKey） */
async function getServerKey() {
  if (_serverPublicKey) return _serverPublicKey;
  if (_fetchingKey) return _fetchingKey;

  _fetchingKey = (async function () {
    try {
      var res = await apiGet("/public-key");
      if (!res.ok || !res.key) throw new Error("无法获取公钥");
      var binaryDer = pemToBinary(res.key);
      _serverPublicKey = await crypto.subtle.importKey(
        "spki",
        binaryDer,
        { name: "RSA-OAEP", hash: "SHA-256" },
        false,
        ["encrypt"]
      );
      return _serverPublicKey;
    } finally {
      _fetchingKey = null;
    }
  })();

  return _fetchingKey;
}

/** 用服务端公钥加密明文，返回 base64 密文 */
async function encryptForServer(plaintext) {
  var key = await getServerKey();
  var encoded = new TextEncoder().encode(plaintext);
  var encrypted = await crypto.subtle.encrypt(
    { name: "RSA-OAEP" },
    key,
    encoded
  );
  return arrayBufferToBase64(encrypted);
}

// ── 暴露给各页面的函数 ──────────────────────────────────────

/** 注册新用户：客户端 RSA 加密密码后发送 */
async function authRegister(username, password) {
  var encrypted = await encryptForServer(password);
  return apiPost("/register", { username, password: encrypted });
}

/** 登录验证：客户端 RSA 加密密码后发送 */
async function authLogin(username, password) {
  var encrypted = await encryptForServer(password);
  return apiPost("/login", { username, password: encrypted });
}

/** 修改密码：客户端 RSA 加密新旧密码后发送 */
async function authChangePassword(username, oldPassword, newPassword) {
  var encryptedOld = await encryptForServer(oldPassword);
  var encryptedNew = await encryptForServer(newPassword);
  return apiPost("/change-password", {
    username,
    oldPassword: encryptedOld,
    newPassword: encryptedNew,
  });
}
