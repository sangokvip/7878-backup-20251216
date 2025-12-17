import React, { useState } from 'react';
import { useToast } from './ui/ToastContext';

let supabaseClientPromise: Promise<any> | null = null;
const getSupabaseClient = async () => {
  if (!supabaseClientPromise) {
    supabaseClientPromise = import('../lib/supabase').then((m) => m.supabase as any);
  }
  return supabaseClientPromise;
};

// Helper function to generate JWT using Web Crypto API (No external libs required)
async function generateJWT(secret: string, role: 'anon' | 'service_role') {
  const enc = new TextEncoder();
  const algorithm = { name: 'HMAC', hash: 'SHA-256' };
  
  // Clean the secret just in case
  const cleanSecret = secret.trim();
  
  const key = await crypto.subtle.importKey(
    'raw', 
    enc.encode(cleanSecret), 
    algorithm, 
    false, 
    ['sign']
  );
  
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    role,
    iss: 'supabase',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 315360000 // 10 years
  };
  
  const base64Url = (str: string) => btoa(str).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const headerEnc = base64Url(JSON.stringify(header));
  const payloadEnc = base64Url(JSON.stringify(payload));
  
  const signature = await crypto.subtle.sign(
    'HMAC', 
    key, 
    enc.encode(`${headerEnc}.${payloadEnc}`)
  );
  
  // Convert signature buffer to binary string correctly for base64
  const signatureArray = Array.from(new Uint8Array(signature));
  const signatureString = signatureArray.map(byte => String.fromCharCode(byte)).join('');
  const signatureEnc = base64Url(signatureString);
  
  return `${headerEnc}.${payloadEnc}.${signatureEnc}`;
}

const DebugPage: React.FC = () => {
  const [logs, setLogs] = useState<{type: 'info'|'success'|'error'|'warning', msg: string, detail?: any}[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [envStatus, setEnvStatus] = useState<any>({});
  
  // JWT Generator State
  const [jwtSecretInput, setJwtSecretInput] = useState('');
  const [jwtRole, setJwtRole] = useState<'anon' | 'service_role'>('service_role');
  const [generatedKey, setGeneratedKey] = useState('');

  const { showToast } = useToast();

  // Helper to add logs
  const addLog = (type: 'info'|'success'|'error'|'warning', msg: string, detail?: any) => {
    // Only log to console in non-production or if explictly requested.
    // Since this is a Debug Page, console logs are acceptable, but we can make them cleaner.
    if (import.meta.env.DEV) {
       console.log(`[${type.toUpperCase()}] ${msg}`, detail || '');
    }
    setLogs(prev => [...prev, { type, msg, detail }]);
  };

  const handleGenerateKey = async () => {
      if (!jwtSecretInput.trim()) {
          showToast("请输入 JWT Secret", "error");
          return;
      }
      try {
          const key = await generateJWT(jwtSecretInput, jwtRole);
          setGeneratedKey(key);
      } catch (e: any) {
          showToast("生成失败: " + e.message, "error");
      }
  };

  // 1. Check Environment Variables (Frontend)
  const checkEnv = () => {
    const env = (import.meta as any).env || {};
    const url = env.VITE_SUPABASE_URL || "";
    const key = env.VITE_SUPABASE_ANON_KEY;
    
    // Detect URL Type
    let urlType = "Unknown";
    if (url.includes("supabase.co")) urlType = "☁️ Supabase Cloud";
    else if (url.includes("localhost") || url.includes("127.0.0.1")) urlType = "🏠 Localhost";
    else if (url.match(/https?:\/\/[^\/]+\.\w+/) || url.length > 5) urlType = "🏢 VPS / Self-Hosted";

    const status = {
        URL_TYPE: urlType,
        URL_VALUE: url, // Show full URL for debugging
        KEY_EXISTS: !!key,
        KEY_START: key ? key.substring(0, 10) + "..." : "MISSING",
        MODE: env.MODE
    };
    setEnvStatus(status);
    
    if (!url || !key) {
        addLog('error', '❌ Frontend Environment Variables Missing. Check .env or Vercel Settings.');
    } else {
        addLog('success', `✅ Frontend Env Detected (${urlType})`);
    }
    return urlType;
  };

  // 2. Test Client-Side Supabase Connection (Public Table)
  const testClientDB = async () => {
      addLog('info', 'Testing Client-Side Supabase Connection (Anon Key)...');
      const start = Date.now();
      try {
          const supabase = await getSupabaseClient();
          const { count, error } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
          
          if (error) {
              if (error.code === 'PGRST301' || error.message.includes('JWT')) {
                  addLog('error', '❌ Client Auth Error.', error);
              } else {
                  addLog('error', `❌ Client DB Error: ${error.message}`, error);
              }
          } else {
              addLog('success', `✅ Client DB Connected in ${Date.now() - start}ms. Total Profiles: ${count}`);
          }
      } catch (e: any) {
          addLog('error', '❌ Client DB Exception', e.message);
      }
  };

  // 3. Test Backend Connectivity & Admin DB Access
  const testBackendPublic = async (frontendUrlType: string) => {
      addLog('info', 'Testing Backend API Public Endpoint (/api/tarot)...');
      const start = Date.now();
      try {
          const res = await fetch('/api/tarot', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ mode: 'pre_register_check' })
          });

          const duration = Date.now() - start;
          const text = await res.text();
          
          if (!res.ok) {
              addLog('error', `❌ Backend HTTP ${res.status}`, text.substring(0, 300));
              
              if (text.includes("Database Connection Failed")) {
                  try {
                      const jsonError = JSON.parse(text);
                      const rawText = jsonError.debug_report?.direct_fetch_text || "";
                      
                      // INTELLIGENT DIAGNOSIS
                      if (
                          rawText.includes("JWSInvalidSignature") || 
                          rawText.includes("JWSError") ||
                          rawText.includes("Invalid authentication credentials")
                      ) {
                          addLog('error', '🔴 CRITICAL: Service Key Invalid');
                          addLog('warning', '💡 Reason: The key in Vercel does not match your VPS JWT Secret.');
                          addLog('info', '👉 FIX: Use the generator below with your REAL JWT_SECRET from .env file.');
                      } else {
                          addLog('error', '👉 FIX: Service Key Invalid or Network Error.', jsonError);
                      }
                  } catch {
                      addLog('error', '👉 ACTION REQUIRED: Service Key Invalid.', 'Your "SUPABASE_SERVICE_ROLE_KEY" in Vercel might be wrong.');
                  }
              }
              return;
          }

          try {
              const json = JSON.parse(text);
              if (json.success) {
                  addLog('success', `✅ Backend & Admin DB Healthy in ${duration}ms`, json);
              } else {
                  addLog('error', '❌ Backend reached, but DB check failed.', json);
              }
          } catch (e) {
              addLog('error', '❌ Backend returned non-JSON response (HTML?)', text.substring(0, 100));
          }
      } catch (e: any) {
          addLog('error', '❌ Network Failed to reach Backend.', e.message);
      }
  };

  // 4. Test Authenticated Request (Token Verification)
  const testBackendAuth = async () => {
      addLog('info', 'Testing Authenticated Backend Request...');
      const supabase = await getSupabaseClient();
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
          addLog('warning', '⚠️ No Active Session. Skipping Auth Test. Please Log In first.');
          return;
      }

      try {
          const res = await fetch('/api/tarot', {
              method: 'POST',
              headers: { 
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${session.access_token}`
              },
              body: JSON.stringify({ mode: 'get_profile' }) // Should return user profile
          });

          const text = await res.text();
          if (!res.ok) {
              if (res.status === 401) {
                  addLog('error', '❌ Backend rejected your token.', text);
              } else {
                  addLog('error', `❌ Backend Auth HTTP ${res.status}`, text);
              }
              return;
          }

          const json = JSON.parse(text);
          if (!json.profile) {
              addLog('warning', '⚠️ Auth worked, but Profile not found.', 'This usually means this user has no row in the profiles table yet (not a DB connection issue). Try registering again, or create the profile for this user.');
          } else {
              addLog('success', '✅ Authenticated Request Successful.', { user_id: json.profile?.id });
          }

      } catch (e: any) {
          addLog('error', '❌ Auth Test Exception', e.message);
      }
  };

  const runDiagnostics = async () => {
      if (isRunning) return;
      setIsRunning(true);
      setLogs([]);
      
      addLog('info', '--- STARTING DIAGNOSTICS ---');
      const urlType = checkEnv();
      await new Promise(r => setTimeout(r, 500));
      await testClientDB();
      await new Promise(r => setTimeout(r, 500));
      await testBackendPublic(urlType);
      await new Promise(r => setTimeout(r, 500));
      await testBackendAuth();
      
      addLog('info', '--- DIAGNOSTICS COMPLETE ---');
      setIsRunning(false);
  };

  return (
    <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in min-h-[80vh] max-w-4xl mx-auto my-8">
        <div className="flex justify-between items-center mb-6 border-b pb-4">
            <h2 className="font-serif text-2xl font-bold text-stone-800">🛠️ 系统全链路诊断 (System Diagnostics)</h2>
            <button 
                onClick={runDiagnostics} 
                disabled={isRunning}
                className={`px-6 py-2 rounded-xl font-bold text-white shadow-md transition-all ${isRunning ? 'bg-stone-400 cursor-wait' : 'bg-purple-600 hover:bg-purple-700 hover:-translate-y-1'}`}
            >
                {isRunning ? 'Running Tests...' : '🚀 开始诊断 (Start)'}
            </button>
        </div>

        {/* KEY GENERATOR TOOL */}
        <div className="bg-indigo-50 border border-indigo-200 p-6 mb-6 rounded-xl shadow-inner">
            <h3 className="text-lg font-bold text-indigo-900 mb-2 flex items-center gap-2">
                🔑 Key 生成器 (Generator)
            </h3>
            <p className="text-sm text-indigo-700 mb-4">
                如果 Key 无效，请使用此工具。直接从 VPS Supabase 的 <code>JWT_SECRET</code> 复制粘贴到下方，并选择要生成的 Key 类型。
            </p>
            <div className="flex gap-2 mb-4">
                <input 
                    type="text" 
                    value={jwtSecretInput}
                    onChange={(e) => setJwtSecretInput(e.target.value)}
                    placeholder="粘贴您的 JWT_SECRET (例如: TGbySy...)"
                    className="flex-grow p-2 border border-indigo-300 rounded text-sm font-mono"
                />
                <select
                    value={jwtRole}
                    onChange={(e) => setJwtRole(e.target.value as 'anon' | 'service_role')}
                    className="p-2 border border-indigo-300 rounded text-sm font-mono bg-white"
                >
                    <option value="service_role">service_role</option>
                    <option value="anon">anon</option>
                </select>
                <button 
                    onClick={handleGenerateKey}
                    className="bg-indigo-600 text-white px-4 py-2 rounded font-bold hover:bg-indigo-700 text-sm"
                >
                    生成 Key
                </button>
            </div>
            {generatedKey && (
                <div className="bg-white p-3 rounded border border-stone-300">
                    <p className="text-xs text-stone-500 font-bold mb-1">Generated {jwtRole} Key (Copy this to Vercel):</p>
                    <div className="text-xs font-mono break-all text-green-600 select-all">{generatedKey}</div>
                </div>
            )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <h3 className="font-bold text-stone-700 mb-2 text-sm uppercase">Frontend Environment</h3>
                <pre className="text-[10px] md:text-xs font-mono text-stone-500 whitespace-pre-wrap overflow-x-auto">
                    {JSON.stringify(envStatus, null, 2)}
                </pre>
            </div>
            <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <h3 className="font-bold text-stone-700 mb-2 text-sm uppercase">Instructions</h3>
                <ul className="text-xs text-stone-600 space-y-1 list-disc list-inside">
                    <li>点击右上角按钮开始测试。</li>
                    <li>红色 ❌ 代表严重错误。</li>
                    <li>请使用上方生成器重新生成 Key 并填入 Vercel。</li>
                </ul>
            </div>
        </div>

        <div className="bg-stone-900 rounded-xl p-4 font-mono text-xs md:text-sm text-stone-300 min-h-[400px] max-h-[600px] overflow-y-auto shadow-inner border border-stone-700 custom-scrollbar">
            {logs.length === 0 && <div className="text-stone-600 italic text-center mt-20">等待开始... (Waiting to start)</div>}
            {logs.map((log, i) => (
                <div key={i} className={`mb-2 pb-2 border-b border-white/5 last:border-0 font-mono break-all animate-fade-in`}>
                    <div className={`font-bold flex items-center gap-2 ${
                        log.type === 'error' ? 'text-red-400' : 
                        log.type === 'success' ? 'text-green-400' : 
                        log.type === 'warning' ? 'text-yellow-400' : 'text-blue-300'
                    }`}>
                        <span>[{new Date().toLocaleTimeString()}]</span>
                        <span>{log.msg}</span>
                    </div>
                    {log.detail && (
                        <div className="mt-1 pl-4 text-stone-500 text-[10px] whitespace-pre-wrap">
                            {typeof log.detail === 'object' ? JSON.stringify(log.detail, null, 2) : String(log.detail)}
                        </div>
                    )}
                </div>
            ))}
        </div>
        
        <div className="mt-4 text-center">
            <button 
                onClick={() => {
                    const text = logs.map(l => `[${l.type.toUpperCase()}] ${l.msg} ${JSON.stringify(l.detail || '')}`).join('\n');
                    navigator.clipboard.writeText(text);
                    showToast("日志已复制到剪贴板", "success");
                }}
                className="text-stone-400 hover:text-stone-600 text-xs underline"
            >
                📋 复制所有日志 (Copy All)
            </button>
        </div>
    </div>
  );
};

export default DebugPage;
