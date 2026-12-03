'use client';

import { useState, useEffect } from 'react';

interface Todo {
  id: number;
  task: string;
  done: boolean;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api';

export default function Home() {
  // 會員狀態管理
  const [token, setToken] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isRegisterMode, setIsRegisterMode] = useState(false); // 切換「登入」或「註冊」表單
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');

  // 待辦清單狀態管理
  const [todos, setTodos] = useState<Todo[]>([]);
  const [inputTask, setInputTask] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // 1. 網頁重整時，檢查瀏覽器 localStorage 裡是否還存著之前的 JWT 通行證
  useEffect(() => {
    const savedToken = localStorage.getItem('jwt_token');
    const savedEmail = localStorage.getItem('user_email');
    if (savedToken && savedEmail) {
      setToken(savedToken);
      setUserEmail(savedEmail);
    }
  }, []);

  // 2. 只要拿到 token，就帶著這張通行證去向後端拿「屬於自己」的清單
  useEffect(() => {
    if (token) {
      fetchTodos(token);
    }
  }, [token]);

  // 處理註冊或登入表單送出
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const endpoint = isRegisterMode ? `${API_BASE}/register` : `${API_BASE}/login`;

    try {
      setLoading(true);
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput, password: passwordInput }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '驗證失敗');
      }

      if (isRegisterMode) {
        // 註冊成功後，自動切換回登入模式並提示使用者
        setIsRegisterMode(false);
        setPasswordInput('');
        setSuccessMsg('註冊成功！請用剛剛的帳號密碼登入');
      } else {
        // 登入成功！把 JWT Token 存進瀏覽器並更新狀態
        localStorage.setItem('jwt_token', data.token);
        localStorage.setItem('user_email', data.email);
        setToken(data.token);
        setUserEmail(data.email);
        setEmailInput('');
        setPasswordInput('');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '無法連線到伺服器');
    } finally {
      setLoading(false);
    }
  };

  // 登出功能：清除瀏覽器里的通行證
  const handleLogout = () => {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_email');
    setToken(null);
    setUserEmail(null);
    setTodos([]);
  };

  // R (Read)：帶著 Authorization Header 讀取資料
  const fetchTodos = async (currentToken: string) => {
    try {
      setErrorMsg(null);
      const res = await fetch(`${API_BASE}/todos`, {
        headers: {
          Authorization: `Bearer ${currentToken}`, // 關鍵：出示通行證！
        },
      });

      if (res.status === 401 || res.status === 403) {
        handleLogout(); // 通行證過期或無效，自動登出
        return;
      }

      if (!res.ok) throw new Error('無法讀取清單');
      const data = await res.json();
      setTodos(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '讀取失敗');
    }
  };

  // C (Create)：帶著通行證新增任務
  const handleAddTodo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputTask.trim() || !token) return;

    try {
      setErrorMsg(null);
      const res = await fetch(`${API_BASE}/todos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ task: inputTask }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || '新增失敗');
      }

      setInputTask('');
      fetchTodos(token);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '新增錯誤');
    }
  };

  // U (Update)：帶著通行證切換完成狀態
  const handleToggleTodo = async (id: number, currentDone: boolean) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/todos/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ done: !currentDone }),
      });
      if (!res.ok) throw new Error('更新失敗');
      fetchTodos(token);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '更新錯誤');
    }
  };

  // D (Delete)：帶著通行證刪除任務
  const handleDeleteTodo = async (id: number) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/todos/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) throw new Error('刪除失敗');
      fetchTodos(token);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '刪除錯誤');
    }
  };

  // ==========================================
  // 畫面 A：尚未登入時，顯示「註冊 / 登入」卡片
  // ==========================================
  if (!token) {
    return (
      <main className="max-w-sm mx-auto mt-16 p-6 bg-white rounded-xl shadow-md text-black">
        <h1 className="text-2xl font-bold mb-2 text-center">
          {isRegisterMode ? '註冊新帳號' : '會員登入'}
        </h1>
        <p className="text-sm text-gray-500 mb-6 text-center">
          登入後即可管理你的專屬雲端待辦清單
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded text-sm">⚠️ {errorMsg}</div>
        )}
        {successMsg && (
          <div className="mb-4 p-3 bg-green-100 text-green-700 rounded text-sm">✅ {successMsg}</div>
        )}

        <form onSubmit={handleAuthSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Email 信箱</label>
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="test@example.com"
              className="w-full border border-gray-300 rounded px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">密碼（至少 6 碼）</label>
            <input
              type="password"
              required
              minLength={6}
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="••••••"
              className="w-full border border-gray-300 rounded px-3 py-2"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded font-medium hover:bg-blue-700 disabled:bg-blue-300"
          >
            {loading ? '處理中...' : isRegisterMode ? '立即註冊' : '登入'}
          </button>
        </form>

        <div className="mt-4 text-center text-sm">
          <button
            type="button"
            onClick={() => {
              setIsRegisterMode(!isRegisterMode);
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            className="text-blue-600 hover:underline"
          >
            {isRegisterMode ? '已經有帳號了？點此登入' : '還沒有帳號？點此免費註冊'}
          </button>
        </div>
      </main>
    );
  }

  // ==========================================
  // 畫面 B：已登入時，顯示「專屬待辦清單」與登出鈕
  // ==========================================
  return (
    <main className="max-w-md mx-auto mt-12 p-6 bg-white rounded-xl shadow-md text-black">
      {/* 頂部會員資訊與登出按鈕 */}
      <div className="flex justify-between items-center pb-4 mb-4 border-b">
        <span className="text-sm text-gray-600">👤 {userEmail}</span>
        <button
          onClick={handleLogout}
          className="text-xs bg-gray-200 hover:bg-gray-300 px-3 py-1 rounded text-gray-700"
        >
          登出
        </button>
      </div>

      <h1 className="text-2xl font-bold mb-4">我的專屬待辦清單</h1>

      {errorMsg && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded text-sm">⚠️ {errorMsg}</div>
      )}

      <form onSubmit={handleAddTodo} className="flex gap-2 mb-6">
        <input
          type="text"
          value={inputTask}
          onChange={(e) => setInputTask(e.target.value)}
          placeholder="輸入新任務..."
          className="flex-1 border border-gray-300 rounded px-3 py-2"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          新增
        </button>
      </form>

      <ul className="space-y-2">
        {todos.length === 0 ? (
          <p className="text-gray-400 text-center">你目前還沒有任何任務，試著新增一筆吧！</p>
        ) : (
          todos.map((item) => (
            <li
              key={item.id}
              className="p-3 bg-gray-100 rounded flex justify-between items-center"
            >
              <span
                onClick={() => handleToggleTodo(item.id, item.done)}
                className={`cursor-pointer flex-1 select-none ${
                  item.done ? 'line-through text-gray-400' : ''
                }`}
              >
                {item.done ? '✅ ' : '⬜ '}
                {item.task}
              </span>
              <button
                onClick={() => handleDeleteTodo(item.id)}
                className="ml-3 text-sm bg-red-500 text-white px-2.5 py-1 rounded hover:bg-red-600"
              >
                刪除
              </button>
            </li>
          ))
        )}
      </ul>
    </main>
  );
}
