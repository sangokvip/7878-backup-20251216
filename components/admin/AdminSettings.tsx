import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { SPREADS } from '../../data/spreads';
import { useToast } from '../ui/ToastContext';

const AdminSettings: React.FC = () => {
    // Settings State
    const [regMode, setRegMode] = useState<'open' | 'invite'>('open');
    const [regularCredits, setRegularCredits] = useState(5);
    const [inviteCredits, setInviteCredits] = useState(10);
    const [dailyCheckinCredits, setDailyCheckinCredits] = useState(3);
    const [cashbackPercentage, setCashbackPercentage] = useState(30);
    const [freeTierCooldown, setFreeTierCooldown] = useState(30); // Added: AI Cooldown
    const [costConfig, setCostConfig] = useState<any>({}); 
    const [promptConfig, setPromptConfig] = useState<any>({}); 
    const [apiKeys, setApiKeys] = useState<any>({}); 
    const [rechargeConfig, setRechargeConfig] = useState<any>({});
    const [publicContent, setPublicContent] = useState<any>({});
    const [quizQuestions, setQuizQuestions] = useState<any[]>([]); 
    const [quizConfig, setQuizConfig] = useState<any>({});
    const [maintenanceMode, setMaintenanceMode] = useState(false);
    const [maintenanceEndTime, setMaintenanceEndTime] = useState('');
    const [maintenanceMessage, setMaintenanceMessage] = useState(''); // New state

    const { showToast } = useToast();
    const today = new Date().toISOString().split('T')[0];

    const fetchData = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const response = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_fetch_data' })
            });
            const data = await response.json();
            if (data.settings) {
                setRegMode(data.settings.reg_mode || 'open');
                setRegularCredits(data.settings.regular_credits ?? 5);
                setInviteCredits(data.settings.invite_credits ?? 10);
                setDailyCheckinCredits(data.settings.daily_checkin_credits ?? 3);
                setCashbackPercentage(data.settings.cashback_percentage ?? 30);
                setFreeTierCooldown(data.settings.free_tier_cooldown ?? 30); // Load setting
                setCostConfig(data.settings.cost_config || {});
                setPromptConfig(data.settings.prompt_config || {});
                setRechargeConfig(data.settings.recharge_config || {});
                setPublicContent(data.settings.public_content || {});
                const incomingApiKeys = data.settings.api_keys || {};
                const normalizedFree = typeof incomingApiKeys.free === 'string'
                    ? incomingApiKeys.free
                    : [incomingApiKeys.free1, incomingApiKeys.free2].filter(Boolean).join('\n');
                setApiKeys({
                    ...incomingApiKeys,
                    free: normalizedFree,
                    free_status: incomingApiKeys.free_status || incomingApiKeys.freeStatus || {}
                });
                if (data.settings.quiz_questions) setQuizQuestions(data.settings.quiz_questions);
                if (data.settings.quiz_config) setQuizConfig(data.settings.quiz_config);
                setMaintenanceMode(data.settings.maintenance_mode || false);
                setMaintenanceEndTime(data.settings.maintenance_end_time || '');
                setMaintenanceMessage(data.settings.maintenance_message || ''); // Fetch
            }
        } catch (e) {
            if (import.meta.env.DEV) console.error(e);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleUpdateSetting = async (key: string, value: any) => {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (!session) return;
  
          // OPTIMIZATION: Send ONLY the changed fields (Partial Update)
          // This prevents overwriting other settings with stale/default state
          let payload: any = {};
  
          if (key === 'reg_mode') { payload = { reg_mode: value }; setRegMode(value); }
          else if (key === 'regular_credits') { payload = { regular_credits: value }; setRegularCredits(value); }
          else if (key === 'invite_credits') { payload = { invite_credits: value }; setInviteCredits(value); }
          else if (key === 'daily_checkin_credits') { payload = { daily_checkin_credits: value }; setDailyCheckinCredits(value); }
          else if (key === 'cashback_percentage') { payload = { cashback_percentage: value }; setCashbackPercentage(value); }
          else if (key === 'free_tier_cooldown') { payload = { free_tier_cooldown: value }; setFreeTierCooldown(value); } // Save handler
          else if (key === 'cost_config') { payload = { cost_config: value }; setCostConfig(value); }
          else if (key === 'recharge_config') { payload = { recharge_config: value }; setRechargeConfig(value); }
          else if (key === 'public_content') { payload = { public_content: value }; setPublicContent(value); }
          else if (key === 'api_keys') { payload = { api_keys: value }; setApiKeys(value); }
          else if (key === 'maintenance') {
              payload = { 
                  maintenance_mode: value.mode, 
                  maintenance_end_time: value.endTime,
                  maintenance_message: value.message
              };
              // Optimistic update
              setMaintenanceMode(value.mode);
              setMaintenanceEndTime(value.endTime);
              setMaintenanceMessage(value.message);
          }
  
          const res = await fetch('/api/admin', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
              body: JSON.stringify({ mode: 'admin_update_settings', settings: payload })
          });
          
          if (res.ok) {
              showToast("✅ 设置已保存 (Saved)", "success");
              // CRITICAL: Re-fetch to ensure DB state matches UI
              await fetchData(); 
          } else {
              showToast("❌ 保存失败 (Failed)", "error");
          }
        } catch(e: any) { showToast("Error: " + e.message, "error"); }
    };

    return (
        <div className="space-y-6 max-w-2xl">
            {/* Maintenance Mode */}
            <div className={`bg-white p-6 rounded-xl border border-stone-200 shadow-sm relative overflow-hidden ${maintenanceMode ? 'border-yellow-400 ring-2 ring-yellow-100' : ''}`}>
                <h4 className="font-bold text-lg text-stone-800 mb-4 border-b pb-2 flex items-center gap-2">
                    <span>🚧</span> 网站维护状态 (Maintenance)
                </h4>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input 
                                type="checkbox" 
                                className="sr-only peer" 
                                checked={maintenanceMode}
                                onChange={(e) => {
                                    // Update local state immediately for UI feedback
                                    setMaintenanceMode(e.target.checked);
                                }}
                            />
                            <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-yellow-500"></div>
                        </label>
                        <span className={`text-sm font-bold ${maintenanceMode ? 'text-yellow-600' : 'text-stone-400'}`}>
                            {maintenanceMode ? '维护模式开启 (Active)' : '正常运行 (Normal)'}
                        </span>
                    </div>
                </div>
                
                {/* Time picker only enabled when mode is checked locally or saved */}
                <div className="space-y-3 bg-stone-50 p-3 rounded-lg">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-bold text-stone-500 uppercase mb-1">预计结束时间 (End Time)</label>
                            <input 
                                type="datetime-local" 
                                value={maintenanceEndTime}
                                onChange={(e) => setMaintenanceEndTime(e.target.value)}
                                className="w-full px-3 py-2 border rounded-lg text-sm"
                            />
                        </div>
                    </div>
                    
                    <div>
                        <label className="block text-xs font-bold text-stone-500 uppercase mb-1">自定义维护公告 (Message)</label>
                        <textarea 
                            value={maintenanceMessage} 
                            onChange={(e) => setMaintenanceMessage(e.target.value)}
                            placeholder="留空则显示默认格式 (包含预计结束时间)"
                            className="w-full px-3 py-2 border rounded-lg text-sm h-20 resize-none focus:ring-2 focus:ring-yellow-500 outline-none"
                        />
                    </div>

                    <div className="flex justify-end pt-2">
                        <button 
                            onClick={() => handleUpdateSetting('maintenance', { mode: maintenanceMode, endTime: maintenanceEndTime, message: maintenanceMessage })}
                            className="px-4 py-2 bg-stone-800 text-white rounded-lg text-xs font-bold shadow-sm hover:bg-stone-700 transition-colors"
                        >
                            💾 确认并保存状态
                        </button>
                    </div>
                    <p className="text-[10px] text-stone-400 mt-2">注意：开启开关后，必须点击右侧“确认并保存”按钮才会生效。</p>
                </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
                <h4 className="font-bold text-lg text-stone-800 mb-4 border-b pb-2">公开内容配置 (About/联系信息)</h4>
                <div className="space-y-3">
                    <p className="text-xs text-stone-500">
                        说明：此配置会影响“关于”页面等公开展示内容。不要在这里放置任何敏感信息。
                    </p>
                    <textarea
                        value={JSON.stringify(publicContent || {}, null, 2)}
                        onChange={(e) => {
                            try {
                                setPublicContent(JSON.parse(e.target.value || '{}'));
                            } catch {
                                setPublicContent(e.target.value);
                            }
                        }}
                        className="w-full px-3 py-2 border rounded-lg font-mono text-xs h-44"
                    />
                    <div className="flex justify-end pt-2">
                        <button
                            onClick={() => {
                                if (typeof publicContent === 'string') {
                                    showToast('❌ JSON 格式不正确', "error");
                                    return;
                                }
                                handleUpdateSetting('public_content', publicContent);
                            }}
                            className="px-6 py-2 bg-stone-800 text-white rounded-lg text-sm font-bold shadow-md hover:bg-stone-700"
                        >
                            保存公开内容
                        </button>
                    </div>
                </div>
            </div>

            <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
                <h4 className="font-bold text-lg text-stone-800 mb-4 border-b pb-2">充值套餐与价格 (支付宝)</h4>
                <div className="space-y-3">
                    <p className="text-xs text-stone-500">
                        说明：此配置会影响用户端展示与支付宝下单校验（请确保金额与积分匹配你希望的营销策略）。
                    </p>
                    <textarea
                        value={JSON.stringify(rechargeConfig || {}, null, 2)}
                        onChange={(e) => {
                            try {
                                setRechargeConfig(JSON.parse(e.target.value || '{}'));
                            } catch {
                                setRechargeConfig(e.target.value);
                            }
                        }}
                        className="w-full px-3 py-2 border rounded-lg font-mono text-xs h-56"
                    />
                    <div className="flex justify-end pt-2">
                        <button
                            onClick={() => {
                                if (typeof rechargeConfig === 'string') {
                                    showToast('❌ JSON 格式不正确', "error");
                                    return;
                                }
                                handleUpdateSetting('recharge_config', rechargeConfig);
                            }}
                            className="px-6 py-2 bg-emerald-600 text-white rounded-lg text-sm font-bold shadow-md hover:bg-emerald-700"
                        >
                            保存充值配置
                        </button>
                    </div>
                </div>
            </div>

            {/* API Key Configuration */}
            <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-red-500"></div>
                <h4 className="font-bold text-lg text-stone-800 mb-2">🔑 API Key 配置 (Hot-Swap)</h4>
                <p className="text-xs text-stone-500 mb-4">在此处配置 Key 将覆盖环境变量。留空则使用默认配置。</p>
                <div className="space-y-3">
                    <div>
                        <label className="block text-xs font-bold text-stone-500 mb-1">Paid API Key (Image Gen Only)</label>
                        <input 
                            type="password" 
                            value={apiKeys.paid || ''} 
                            onChange={(e) => setApiKeys({...apiKeys, paid: e.target.value})} 
                            placeholder="AIzaSy..." 
                            className="w-full px-3 py-2 border rounded-lg font-mono text-xs" 
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-stone-500 mb-1">Free API Keys (Text) - 每行一个</label>
                        <textarea
                            value={apiKeys.free || ''}
                            onChange={(e) => setApiKeys({ ...apiKeys, free: e.target.value })}
                            placeholder={`AIzaSy...\nAIzaSy...\nAIzaSy...`}
                            className="w-full px-3 py-2 border rounded-lg font-mono text-xs h-28"
                        />
                    </div>

                    {Object.keys(apiKeys.free_status || {}).length > 0 && (
                        <div className="bg-stone-50 border rounded-lg p-3">
                            <div className="text-xs font-bold text-stone-600 mb-2">今日自动标记不可用的 Free Keys</div>
                            <div className="space-y-1">
                                {Object.entries(apiKeys.free_status || {})
                                    .filter(([, v]: any) => v?.disabled_on === today)
                                    .slice(0, 8)
                                    .map(([k, v]: any) => (
                                        <div key={k} className="flex items-center justify-between text-[11px] font-mono">
                                            <span className="text-stone-700 truncate pr-2" title={k}>{k}</span>
                                            <span className="text-stone-500 shrink-0">{v?.reason || 'unknown'}</span>
                                        </div>
                                    ))}
                            </div>
                            <div className="text-[10px] text-stone-400 mt-2">
                                说明：当某个 Key 触发 429/Quota/Invalid 等错误时，系统会自动切换下一个 Key，并将该 Key 标记为“今天疑似超额/失效”。
                            </div>
                        </div>
                    )}
                    <div className="flex justify-end pt-2">
                        <button onClick={() => handleUpdateSetting('api_keys', apiKeys)} className="px-4 py-2 bg-stone-800 text-white rounded-lg text-xs font-bold">保存 Keys 配置</button>
                    </div>
                </div>
            </div>

            {/* Registration Mode */}
            <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
                <h4 className="font-bold text-lg text-stone-800 mb-4 border-b pb-2">注册模式控制</h4>
                <div className="flex gap-4 mb-4">
                    <button onClick={() => handleUpdateSetting('reg_mode', 'open')} className={`flex-1 py-4 rounded-xl border-2 font-bold transition-all ${regMode === 'open' ? 'border-green-500 bg-green-50 text-green-700' : 'border-stone-200 text-stone-400'}`}>🌍 开放注册<div className="text-xs font-normal mt-1 opacity-70">任何人均可直接注册</div></button>
                    <button onClick={() => handleUpdateSetting('reg_mode', 'invite')} className={`flex-1 py-4 rounded-xl border-2 font-bold transition-all ${regMode === 'invite' ? 'border-blue-500 bg-blue-50 text-blue-700' : 'border-stone-200 text-stone-400'}`}>🔒 邀请注册<div className="text-xs font-normal mt-1 opacity-70">必须持有邀请码才可注册</div></button>
                </div>
            </div>

            {/* Free Credits Config */}
            <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
                <h4 className="font-bold text-lg text-stone-800 mb-4 border-b pb-2">积分与限制配置</h4>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                      <span className="text-stone-600 font-bold">普通注册赠送 (Open Reg):</span>
                      <div className="flex gap-2">
                          <input type="number" value={regularCredits} onChange={(e) => setRegularCredits(Number(e.target.value))} className="px-3 py-2 border rounded-lg w-20 text-center font-bold" />
                          <button onClick={() => handleUpdateSetting('regular_credits', regularCredits)} className="px-3 py-2 bg-stone-800 text-white rounded-lg text-sm font-bold">保存</button>
                      </div>
                  </div>
                  <div className="flex items-center justify-between">
                      <span className="text-stone-600 font-bold">邀请注册赠送 (Invite Code):</span>
                      <div className="flex gap-2">
                          <input type="number" value={inviteCredits} onChange={(e) => setInviteCredits(Number(e.target.value))} className="px-3 py-2 border rounded-lg w-20 text-center font-bold" />
                          <button onClick={() => handleUpdateSetting('invite_credits', inviteCredits)} className="px-3 py-2 bg-stone-800 text-white rounded-lg text-sm font-bold">保存</button>
                      </div>
                  </div>
                  <div className="flex items-center justify-between">
                      <span className="text-stone-600 font-bold">每日签到奖励 (Daily Check-in):</span>
                      <div className="flex gap-2">
                          <input type="number" value={dailyCheckinCredits} onChange={(e) => setDailyCheckinCredits(Number(e.target.value))} className="px-3 py-2 border rounded-lg w-20 text-center font-bold" />
                          <button onClick={() => handleUpdateSetting('daily_checkin_credits', dailyCheckinCredits)} className="px-3 py-2 bg-stone-800 text-white rounded-lg text-sm font-bold">保存</button>
                      </div>
                  </div>
                  <div className="flex items-center justify-between">
                      <div>
                          <span className="text-stone-600 font-bold block">充值返现比例 (Cashback %):</span>
                          <span className="text-xs text-stone-400">按充值人民币金额计算，四舍五入取整数</span>
                      </div>
                      <div className="flex gap-2">
                          <input
                              type="number"
                              value={cashbackPercentage}
                              min={0}
                              max={100}
                              onChange={(e) => setCashbackPercentage(Number(e.target.value))}
                              className="px-3 py-2 border rounded-lg w-20 text-center font-bold"
                          />
                          <button
                              onClick={() => {
                                  const v = Number(cashbackPercentage);
                                  if (!Number.isFinite(v) || v < 0 || v > 100) {
                                      showToast('❌ 请输入 0~100 的比例', "warning");
                                      return;
                                  }
                                  handleUpdateSetting('cashback_percentage', v);
                              }}
                              className="px-3 py-2 bg-stone-800 text-white rounded-lg text-sm font-bold"
                          >
                              保存
                          </button>
                      </div>
                  </div>
                  {/* NEW: Free Tier Cooldown */}
                  <div className="flex items-center justify-between bg-yellow-50 p-2 rounded-lg border border-yellow-100">
                      <div>
                          <span className="text-yellow-800 font-bold block">免费会员 AI 冷却时间 (分钟):</span>
                          <span className="text-xs text-yellow-600">VIP 会员无冷却限制</span>
                      </div>
                      <div className="flex gap-2">
                          <input type="number" value={freeTierCooldown} onChange={(e) => setFreeTierCooldown(Number(e.target.value))} className="px-3 py-2 border rounded-lg w-20 text-center font-bold" />
                          <button onClick={() => handleUpdateSetting('free_tier_cooldown', freeTierCooldown)} className="px-3 py-2 bg-yellow-600 text-white rounded-lg text-sm font-bold hover:bg-yellow-700">保存</button>
                      </div>
                  </div>
                </div>
            </div>

            {/* Cost Settings */}
            <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
                <h4 className="font-bold text-lg text-stone-800 mb-4 border-b pb-2">扣费规则设置 (消耗积分)</h4>
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div><label className="block text-xs font-bold text-stone-500 mb-1">通用牌阵解读 (Default)</label><input type="number" value={costConfig.default_spread ?? 1} onChange={(e) => setCostConfig({...costConfig, default_spread: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" /></div>
                        <div><label className="block text-xs font-bold text-stone-500 mb-1">AI 绘图 (Image Gen)</label><input type="number" value={costConfig.image_generation ?? 1} onChange={(e) => setCostConfig({...costConfig, image_generation: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" /></div>
                        <div><label className="block text-xs font-bold text-stone-500 mb-1">单牌深度解析 (Analysis)</label><input type="number" value={costConfig.single_card_analysis ?? 1} onChange={(e) => setCostConfig({...costConfig, single_card_analysis: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" /></div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 bg-purple-50 p-4 rounded-xl border border-purple-100">
                        <div className="col-span-2 text-xs font-bold text-purple-700 uppercase mb-1">神秘西玄 (Mystic West) 定价</div>
                        <div><label className="block text-xs font-bold text-stone-500 mb-1">雷诺曼 (Lenormand)</label><input type="number" value={costConfig.lenormand_reading ?? 1} onChange={(e) => setCostConfig({...costConfig, lenormand_reading: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" /></div>
                        <div><label className="block text-xs font-bold text-stone-500 mb-1">卢恩符文 (Runes)</label><input type="number" value={costConfig.rune_reading ?? 1} onChange={(e) => setCostConfig({...costConfig, rune_reading: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" /></div>
                        <div><label className="block text-xs font-bold text-stone-500 mb-1">神谕卡 (Oracle)</label><input type="number" value={costConfig.oracle_generation ?? 1} onChange={(e) => setCostConfig({...costConfig, oracle_generation: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" /></div>
                        <div><label className="block text-xs font-bold text-stone-500 mb-1">土占术 (Geomancy)</label><input type="number" value={costConfig.geomancy_reading ?? 1} onChange={(e) => setCostConfig({...costConfig, geomancy_reading: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" /></div>
                        <div><label className="block text-xs font-bold text-stone-500 mb-1">占星 (Astrology)</label><input type="number" value={costConfig.astrology_reading ?? 1} onChange={(e) => setCostConfig({...costConfig,astrology_reading: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" /></div>
                        <div><label className="block text-xs font-bold text-stone-500 mb-1">卡巴拉 (Kabbalah)</label><input type="number" value={costConfig.kabbalah_analysis ?? 1} onChange={(e) => setCostConfig({...costConfig, kabbalah_analysis: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" /></div>
                        <div><label className="block text-xs font-bold text-stone-500 mb-1">灵数 (Numerology)</label><input type="number" value={costConfig.numerology_report ?? 1} onChange={(e) => setCostConfig({...costConfig, numerology_report: Number(e.target.value)})} className="w-full px-3 py-2 border rounded-lg" /></div>
                    </div>

                    <div className="border-t pt-4">
                        <label className="block text-xs font-bold text-stone-500 mb-2">特殊牌阵定价 (Overrides)</label>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                            {Object.values(SPREADS).map((s:any) => (
                                <div key={s.id} className="flex items-center justify-between bg-stone-50 p-2 rounded">
                                    <span className="truncate pr-2" title={s.name}>{s.name}</span>
                                    <input type="number" placeholder="Default" className="w-16 px-1 border rounded text-center" value={costConfig.spread_overrides?.[s.id] ?? ''} onChange={(e) => { const val = e.target.value ? Number(e.target.value) : undefined; const newOverrides = { ...(costConfig.spread_overrides || {}) }; if (val === undefined) delete newOverrides[s.id]; else newOverrides[s.id] = val; setCostConfig({ ...costConfig, spread_overrides: newOverrides }); }} />
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="flex justify-end pt-2"><button onClick={() => handleUpdateSetting('cost_config', costConfig)} className="px-6 py-2 bg-purple-600 text-white rounded-lg text-sm font-bold shadow-md hover:bg-purple-700">保存扣费规则</button></div>
                </div>
            </div>
        </div>
    );
};

export default AdminSettings;
