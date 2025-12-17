
import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { sanitizeHtml } from '../../services/geminiService';

const AdminReadings: React.FC = () => {
    const [readings, setReadings] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [expandedReadingId, setExpandedReadingId] = useState<string | null>(null);
    const [readingCategory, setReadingCategory] = useState<'divination' | 'art' | 'plan' | 'all'>('divination');
    const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null);

    const [migrating, setMigrating] = useState(false);
    const [migrateResult, setMigrateResult] = useState<any>(null);
    const [migrateError, setMigrateError] = useState<string | null>(null);
    
    // Pagination & Search
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [userSearch, setUserSearch] = useState(''); // Search by username input
    const [activeSearch, setActiveSearch] = useState(''); // Actual search query

    const fetchReadings = async () => {
        setLoading(true);
        setReadings([]); 
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;
            const response = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ 
                    mode: 'admin_fetch_all_readings',
                    category: readingCategory,
                    page: page,
                    pageSize: 20,
                    search: activeSearch
                })
            });
            const data = await response.json();
            if (data.success) {
                setReadings(data.readings || []);
                setTotalPages(Math.max(1, Math.ceil((data.totalCount || 0) / 20)));
            }
        } catch(e) {
            if (import.meta.env.DEV) console.error(e);
        } finally { setLoading(false); }
    };

    useEffect(() => {
        fetchReadings();
    }, [readingCategory, page, activeSearch]);

    useEffect(() => {
        setMigrateError(null);
        setMigrateResult(null);
        setMigrating(false);
    }, [readingCategory]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        setActiveSearch(userSearch);
        setPage(1);
    };

    const handleMigrateSpiritPlaza = async () => {
        setMigrating(true);
        setMigrateError(null);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) return;

            const response = await fetch('/api/admin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                body: JSON.stringify({ mode: 'admin_migrate_spirit_plaza_images', batchSize: 10 })
            });
            const data = await response.json();
            if (!data?.success) {
                throw new Error(data?.error || '迁移失败');
            }
            setMigrateResult(data);
        } catch (e: any) {
            setMigrateError(e?.message || '迁移失败');
        } finally {
            setMigrating(false);
        }
    };

    const handleExpandReading = async (reading: any) => {
        if (expandedReadingId === reading.id) {
            setExpandedReadingId(null);
            return;
        }
        
        setExpandedReadingId(reading.id);
  
        // Check if we need to load full content.
        // Logic: if 'full_loaded' is false (from API) OR if interpretation is missing/short when it should be long.
        // For Art, interpretation is URL, usually loaded.
        // For Text, API now sends truncated text + full_loaded=false.
        if (reading.full_loaded === false || !reading.interpretation) {
            setLoadingDetailId(reading.id);
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) return;
                
                const res = await fetch('/api/admin', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
                    body: JSON.stringify({ mode: 'admin_get_reading_detail', reading_id: reading.id })
                });
                
                const data = await res.json();
                if (data.success && data.interpretation) {
                    // Update local state with fetched detail and mark as loaded
                    setReadings(prev => prev.map(r => r.id === reading.id ? { ...r, interpretation: data.interpretation, full_loaded: true } : r));
                }
            } catch (e) {
                if (import.meta.env.DEV) console.error("Failed to load details", e);
            } finally {
                setLoadingDetailId(null);
            }
        }
    };

    const fmt = (d: string) => d ? new Date(d).toLocaleString('zh-CN', {month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit'}) : '-';

    return (
        <div className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm flex flex-col h-full min-h-[600px]">
            {/* Filter & Controls */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-stone-50 p-4 border-b border-stone-200">
                <div className="flex gap-2 overflow-x-auto no-scrollbar w-full md:w-auto">
                    <button onClick={() => {setReadingCategory('divination'); setPage(1);}} className={`px-4 py-2 text-sm font-bold rounded-lg transition-colors whitespace-nowrap ${readingCategory === 'divination' ? 'bg-purple-600 text-white shadow-md' : 'bg-white border border-stone-200 text-stone-500 hover:text-stone-700'}`}>🔮 占卜</button>
                    <button onClick={() => {setReadingCategory('art'); setPage(1);}} className={`px-4 py-2 text-sm font-bold rounded-lg transition-colors whitespace-nowrap ${readingCategory === 'art' ? 'bg-pink-600 text-white shadow-md' : 'bg-white border border-stone-200 text-stone-500 hover:text-stone-700'}`}>🎨 绘图</button>
                    <button onClick={() => {setReadingCategory('plan'); setPage(1);}} className={`px-4 py-2 text-sm font-bold rounded-lg transition-colors whitespace-nowrap ${readingCategory === 'plan' ? 'bg-blue-600 text-white shadow-md' : 'bg-white border border-stone-200 text-stone-500 hover:text-stone-700'}`}>🎓 计划</button>
                    <button onClick={() => {setReadingCategory('all'); setPage(1);}} className={`px-4 py-2 text-sm font-bold rounded-lg transition-colors whitespace-nowrap ${readingCategory === 'all' ? 'bg-stone-800 text-white shadow-md' : 'bg-white border border-stone-200 text-stone-500 hover:text-stone-700'}`}>📂 全部</button>
                </div>
                
                <div className="flex gap-2 w-full md:w-auto">
                    <form onSubmit={handleSearch} className="flex gap-2 flex-grow">
                        <input 
                            type="text" 
                            value={userSearch} 
                            onChange={(e) => setUserSearch(e.target.value)} 
                            placeholder="筛选用户名..." 
                            className="px-3 py-2 border rounded-lg text-sm flex-grow md:w-48 focus:ring-2 focus:ring-purple-500 outline-none"
                        />
                        <button type="submit" className="px-3 py-2 bg-stone-200 text-stone-600 rounded-lg text-sm font-bold hover:bg-stone-300">🔍</button>
                    </form>
                    {readingCategory === 'art' && (
                        <button
                            onClick={handleMigrateSpiritPlaza}
                            disabled={migrating}
                            className="px-3 py-2 bg-white border border-stone-200 text-stone-600 hover:bg-stone-50 rounded-lg font-bold text-sm disabled:opacity-50 whitespace-nowrap"
                        >
                            {migrating ? '迁移中...' : '迁移 data: 图片'}
                        </button>
                    )}
                    <button onClick={fetchReadings} className="px-3 py-2 bg-white border border-stone-200 text-stone-400 hover:text-stone-600 rounded-lg font-bold">⟳</button>
                </div>
            </div>

            {readingCategory === 'art' && (migrateError || migrateResult) && (
                <div className={`mx-4 mt-4 p-3 rounded-lg border text-sm ${migrateError ? 'bg-red-50 border-red-200 text-red-700' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                    {migrateError ? (
                        <div>迁移失败：{migrateError}</div>
                    ) : (
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                            <div>
                                本批次：扫描 {migrateResult.scanned} 条，迁移成功 {migrateResult.migrated} 条，失败 {migrateResult.failed} 条。
                            </div>
                            <div className="font-mono text-xs opacity-80">remaining: {migrateResult.remaining} (before: {migrateResult.beforeRemaining})</div>
                        </div>
                    )}
                </div>
            )}

            <div className="md:hidden flex-grow overflow-y-auto">
                {loading && readings.length === 0 ? (
                    <div className="p-10 text-center text-stone-400">加载中...</div>
                ) : readings.length === 0 ? (
                    <div className="p-10 text-center text-stone-400">暂无此分类记录</div>
                ) : (
                    <div className="p-4 space-y-3">
                        {readings.map((r) => (
                            <div key={r.id} className={`bg-white border border-stone-200 rounded-xl overflow-hidden shadow-sm ${expandedReadingId === r.id ? 'ring-2 ring-purple-200' : ''}`}>
                                <button onClick={() => handleExpandReading(r)} className="w-full text-left p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="font-bold text-stone-800 truncate">{r.username}</div>
                                            <div className="text-xs text-stone-400">{fmt(r.created_at)}</div>
                                        </div>
                                        <div className="text-xs font-bold text-purple-600 bg-purple-50 px-2 py-1 rounded border border-purple-100 shrink-0">{r.spread_name}</div>
                                    </div>
                                    <div className="mt-2 font-bold text-stone-800 text-sm line-clamp-2">{r.question || '无提问'}</div>
                                    <div className="mt-2 text-xs text-stone-500 line-clamp-2">
                                        {r.spread_name === 'SPIRIT_CARD_ART'
                                            ? (r.interpretation ? '[图片已加载]' : '[点击展开查看图片]')
                                            : (r.interpretation ? r.interpretation.replace(/<[^>]+>/g, '') : '(点击加载内容...)')}
                                    </div>
                                    <div className="mt-2 text-right text-xs text-stone-400">{expandedReadingId === r.id ? '▲' : '▼'}</div>
                                </button>

                                {expandedReadingId === r.id && (
                                    <div className="border-t border-stone-200 bg-stone-50/50 p-4">
                                        {loadingDetailId === r.id ? (
                                            <div className="text-center py-8 text-stone-400 flex flex-col items-center gap-2">
                                                <div className="w-6 h-6 border-2 border-stone-300 border-t-purple-600 rounded-full animate-spin"></div>
                                                <span>正在加载详细内容 (Fetching Full Content)...</span>
                                            </div>
                                        ) : (
                                            <>
                                                {r.cards && Object.keys(r.cards).length > 0 && r.spread_name !== 'SPIRIT_CARD_ART' && (
                                                    <div className="flex flex-wrap gap-2 mb-4 p-3 bg-white rounded-lg border border-stone-200 shadow-sm">
                                                        {Object.values(r.cards).sort((a:any, b:any) => (a.id || 0) - (b.id || 0)).map((c: any, i: number) => (
                                                            <div key={i} className="flex items-center gap-1 text-xs border border-stone-100 bg-stone-50 px-2 py-1 rounded">
                                                                <span>{c.icon || '🃏'}</span>
                                                                <span className={c.isReversed ? 'text-rose-600 font-bold' : 'text-stone-700 font-bold'}>
                                                                    {c.name} {c.isReversed && '(逆)'}
                                                                </span>
                                                                {c.positionName && <span className="text-stone-400 text-[10px] ml-1">[{c.positionName}]</span>}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {r.spread_name === 'SPIRIT_CARD_ART' ? (
                                                    <div className="flex justify-center bg-white p-3 rounded-lg border border-stone-200 shadow-sm">
                                                        {r.interpretation ? (
                                                            <img src={r.interpretation} alt="Art" className="max-h-[70vh] w-auto object-contain rounded shadow-md" />
                                                        ) : (
                                                            <div className="text-red-400 text-sm">图片数据丢失或加载失败</div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="bg-white p-4 rounded-lg border border-stone-200 shadow-sm">
                                                        <div
                                                            className="prose prose-sm max-w-none text-stone-700 font-serif leading-relaxed"
                                                            dangerouslySetInnerHTML={{ __html: sanitizeHtml(r.interpretation || '').replace(/\n/g, '<br>') }}
                                                        />
                                                    </div>
                                                )}

                                                <div className="mt-4 flex items-center justify-between gap-3 text-xs">
                                                    <div className="text-stone-500">
                                                        扣除：<span className="font-bold text-rose-600">{typeof r.credits_spent === 'number' ? r.credits_spent : '-'}</span>
                                                    </div>
                                                    <div className="text-stone-500">
                                                        余额：<span className="font-bold text-emerald-700">{typeof r.credits_after === 'number' ? r.credits_after : '-'}</span>
                                                    </div>
                                                </div>

                                                <div className="mt-2 text-right">
                                                    <span className="text-[10px] text-stone-400 font-mono">ID: {r.id} | User ID: {r.user_id}</span>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="hidden md:block overflow-x-auto flex-grow">
              <table className="w-full text-sm text-left min-w-[800px]">
                  <thead className="bg-stone-100 text-stone-500 font-bold uppercase tracking-wider text-xs">
                      <tr>
                          <th className="p-4 w-40">时间 / 用户</th>
                          <th className="p-4 w-60">问题 / 牌阵</th>
                          <th className="p-4">状态 / 摘要</th>
                          <th className="p-4 w-32">扣除 / 余额</th>
                          <th className="p-4 w-10"></th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-50">
                      {loading && readings.length === 0 ? (
                          <tr><td colSpan={5} className="p-10 text-center text-stone-400">加载中...</td></tr>
                      ) : readings.length === 0 ? (
                          <tr><td colSpan={5} className="p-10 text-center text-stone-400">暂无此分类记录</td></tr>
                      ) : readings.map(r => (
                          <React.Fragment key={r.id}>
                              <tr 
                                  onClick={() => handleExpandReading(r)}
                                  className={`hover:bg-stone-50 transition-colors cursor-pointer ${expandedReadingId === r.id ? 'bg-purple-50' : ''}`}
                              >
                                  <td className="p-4">
                                      <div className="text-stone-700 font-bold truncate max-w-[150px]">{r.username}</div>
                                      <div className="text-xs text-stone-400">{fmt(r.created_at)}</div>
                                  </td>
                                  <td className="p-4">
                                      <div className="font-bold text-stone-800 line-clamp-2 max-w-[200px]">{r.question || '无提问'}</div>
                                      <div className="text-xs text-purple-600 bg-purple-50 inline-block px-1 rounded mt-1 border border-purple-100">{r.spread_name}</div>
                                  </td>
                                  <td className="p-4">
                                      <div className="flex items-start gap-2">
                                          {r.status === 'error' && (
                                              <span className="shrink-0 w-2 h-2 rounded-full bg-red-500 mt-1.5" title="Server Error or Failure"></span>
                                          )}
                                          {r.status === 'empty' && (
                                              <span className="shrink-0 w-2 h-2 rounded-full bg-yellow-400 mt-1.5" title="Empty Response"></span>
                                          )}
                                          {r.status === 'success' && (
                                              <span className="shrink-0 w-2 h-2 rounded-full bg-green-400 mt-1.5" title="Success"></span>
                                          )}
                                          
                                          <div className={`text-xs line-clamp-2 ${r.status === 'error' ? 'text-red-500 font-bold' : r.status === 'empty' ? 'text-yellow-600' : 'text-stone-600'}`}>
                                              {r.spread_name === 'SPIRIT_CARD_ART' 
                                                  ? (r.interpretation ? '[图片已加载]' : '[点击展开查看图片]') 
                                                  : (r.interpretation ? r.interpretation.replace(/<[^>]+>/g, '') : '(点击加载内容...)')}
                                          </div>
                                      </div>
                                  </td>
                                  <td className="p-4">
                                      <div className="text-xs text-stone-500">
                                          扣除：<span className="font-bold text-rose-600">{typeof r.credits_spent === 'number' ? r.credits_spent : '-'}</span>
                                      </div>
                                      <div className="text-xs text-stone-500 mt-1">
                                          余额：<span className="font-bold text-emerald-700">{typeof r.credits_after === 'number' ? r.credits_after : '-'}</span>
                                      </div>
                                  </td>
                                  <td className="p-4 text-center text-stone-400 text-xs">
                                      {expandedReadingId === r.id ? '▲' : '▼'}
                                  </td>
                              </tr>
                              {expandedReadingId === r.id && (
                                  <tr className="bg-stone-50/50 animate-fade-in">
                                      <td colSpan={5} className="p-0 border-b border-stone-200">
                                          <div className="p-6">
                                              {/* Loading State for On-Demand Fetch */}
                                              {loadingDetailId === r.id ? (
                                                  <div className="text-center py-8 text-stone-400 flex flex-col items-center gap-2">
                                                      <div className="w-6 h-6 border-2 border-stone-300 border-t-purple-600 rounded-full animate-spin"></div>
                                                      <span>正在加载详细内容 (Fetching Full Content)...</span>
                                                  </div>
                                              ) : (
                                                  <>
                                                      {r.cards && Object.keys(r.cards).length > 0 && r.spread_name !== 'SPIRIT_CARD_ART' && (
                                                          <div className="flex flex-wrap gap-2 mb-4 p-3 bg-white rounded-lg border border-stone-200 shadow-sm">
                                                              {Object.values(r.cards).sort((a:any, b:any) => (a.id || 0) - (b.id || 0)).map((c: any, i: number) => (
                                                                  <div key={i} className="flex items-center gap-1 text-xs border border-stone-100 bg-stone-50 px-2 py-1 rounded">
                                                                      <span>{c.icon || '🃏'}</span>
                                                                      <span className={c.isReversed ? 'text-rose-600 font-bold' : 'text-stone-700 font-bold'}>
                                                                          {c.name} {c.isReversed && '(逆)'}
                                                                      </span>
                                                                      {c.positionName && <span className="text-stone-400 text-[10px] ml-1">[{c.positionName}]</span>}
                                                                  </div>
                                                              ))}
                                                          </div>
                                                      )}
                                                      
                                                      {r.spread_name === 'SPIRIT_CARD_ART' ? (
                                                          <div className="flex justify-center bg-white p-4 rounded-lg border border-stone-200 shadow-sm">
                                                              {r.interpretation ? (
                                                                  <img src={r.interpretation} alt="Art" className="max-h-[400px] rounded shadow-md" />
                                                              ) : (
                                                                  <div className="text-red-400 text-sm">图片数据丢失或加载失败</div>
                                                              )}
                                                          </div>
                                                      ) : (
                                                          <div className="bg-white p-4 rounded-lg border border-stone-200 shadow-sm">
                                                              <div 
                                                                  className="prose prose-sm max-w-none text-stone-700 font-serif leading-relaxed"
                                                                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(r.interpretation || '').replace(/\n/g, '<br>') }} 
                                                              />
                                                          </div>
                                                      )}

                                                      <div className="mt-4 flex items-center justify-between gap-3 text-xs">
                                                          <div className="text-stone-500">
                                                              扣除：<span className="font-bold text-rose-600">{typeof r.credits_spent === 'number' ? r.credits_spent : '-'}</span>
                                                          </div>
                                                          <div className="text-stone-500">
                                                              余额：<span className="font-bold text-emerald-700">{typeof r.credits_after === 'number' ? r.credits_after : '-'}</span>
                                                          </div>
                                                      </div>
                                                      <div className="mt-2 text-right">
                                                          <span className="text-[10px] text-stone-400 font-mono">ID: {r.id} | User ID: {r.user_id}</span>
                                                      </div>
                                                  </>
                                              )}
                                          </div>
                                      </td>
                                  </tr>
                              )}
                          </React.Fragment>
                      ))}
                  </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="p-4 border-t border-stone-100 flex justify-between items-center bg-stone-50">
                <button 
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 bg-white border border-stone-300 rounded text-sm disabled:opacity-50"
                >
                    上一页
                </button>
                <span className="text-sm text-stone-500">
                    第 {page} 页 / 共 {totalPages} 页
                </span>
                <button 
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-4 py-2 bg-white border border-stone-300 rounded text-sm disabled:opacity-50"
                >
                    下一页
                </button>
            </div>
        </div>
    );
};

export default AdminReadings;
