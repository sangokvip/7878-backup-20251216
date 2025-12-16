
import React, { useState, useEffect, memo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../../lib/supabase';
import { useToast } from '../ui/ToastContext';

// Skeleton Loader for Gallery
const GallerySkeleton = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mb-8">
        {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="rounded-xl overflow-hidden shadow-md border border-stone-200 bg-stone-50 h-0 pb-[133%] relative animate-pulse">
                <div className="absolute inset-0 bg-stone-200"></div>
                <div className="absolute bottom-0 inset-x-0 h-16 bg-stone-300"></div>
            </div>
        ))}
    </div>
);

// Gallery Item Component
const GalleryItem = memo(({ item, onDelete, onView, onDownload }: { item: any, onDelete: (id: string, e: React.MouseEvent) => void, onView: (src: string, title: string) => void, onDownload: (src: string, title: string) => void }) => {
    const meta = item.cards || {};
    const title = item.question || 'Untitled';
    
    return (
        <div className="group relative rounded-xl overflow-hidden shadow-md border border-stone-200 bg-stone-50 hover:shadow-xl transition-all">
            <div 
                className="w-full aspect-[3/4] cursor-zoom-in relative bg-stone-200"
                onClick={() => onView(item.interpretation, meta.cardName || title)}
            >
                <img 
                    src={item.interpretation} 
                    alt={title} 
                    className="w-full h-full object-cover" 
                    loading="lazy" 
                    decoding="async"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors"></div>
            </div>
            
            <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/50 to-transparent flex flex-col justify-end gap-2 translate-y-2 group-hover:translate-y-0 transition-transform">
                <div className="text-white">
                    <h4 className="font-bold text-xs truncate">{meta.cardName || title}</h4>
                    <p className="text-white/60 text-[10px]">{meta.style || 'Art'}</p>
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                        onClick={() => onView(item.interpretation, meta.cardName || title)} 
                        className="flex-1 bg-white/20 text-white px-2 py-1.5 rounded text-xs font-bold hover:bg-white/30 backdrop-blur-sm flex items-center justify-center gap-1"
                    >
                        <span>👁️</span> 查看
                    </button>
                    <button 
                        onClick={() => onDownload(item.interpretation, `TarotArt-${item.id}`)} 
                        className="flex-1 bg-white/20 text-white px-2 py-1.5 rounded text-xs font-bold hover:bg-white/30 backdrop-blur-sm flex items-center justify-center gap-1"
                    >
                        <span>⬇️</span> 下载
                    </button>
                    <button 
                        onClick={(e) => onDelete(item.id, e)} 
                        className="bg-red-500/80 text-white px-2 py-1.5 rounded text-xs font-bold hover:bg-red-600 backdrop-blur-sm"
                    >
                        🗑️
                    </button>
                </div>
            </div>
        </div>
    );
}, (prev, next) => prev.item.id === next.item.id);

interface UserGalleryProps {
    userId: string;
}

const UserGallery: React.FC<UserGalleryProps> = ({ userId }) => {
    const { showToast } = useToast();
    const [gallery, setGallery] = useState<any[]>([]);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);
    const [loading, setLoading] = useState(false);
    const [initialized, setInitialized] = useState(false);
    const [viewingImage, setViewingImage] = useState<{src: string, title: string} | null>(null);

    const fetchGalleryData = async (currentPage: number) => {
        setLoading(true);
        const PAGE_SIZE = 6;
        const from = currentPage * PAGE_SIZE;
        const to = from + PAGE_SIZE - 1;

        const { data, error } = await supabase.from('readings')
            .select('*')
            .eq('user_id', userId)
            .eq('spread_name', 'SPIRIT_CARD_ART')
            .order('created_at', { ascending: false })
            .range(from, to);
        
        if (error) {
            console.error("Gallery Fetch Error:", error);
            showToast("加载画廊失败", 'error');
        } else {
            if (data.length < PAGE_SIZE) setHasMore(false);
            setGallery(prev => currentPage === 0 ? data : [...prev, ...data]);
        }
        setLoading(false);
    };

    useEffect(() => {
        if (!initialized) {
            setInitialized(true);
            fetchGalleryData(0);
        }
    }, [initialized, userId]);

    const handleLoadMore = () => {
        const nextPage = page + 1;
        setPage(nextPage);
        fetchGalleryData(nextPage);
    };

    const handleDelete = useCallback(async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm("确定删除这张作品？")) return;
        const { error } = await supabase.from('readings').delete().eq('id', id);
        if (!error) {
            showToast("删除成功", 'success');
            setGallery(prev => prev.filter(h => h.id !== id));
        } else {
            showToast("删除失败", 'error');
        }
    }, [showToast]);

    const handleDownload = useCallback((base64: string, filename: string) => {
        const link = document.createElement('a'); 
        link.href = base64; 
        link.download = `${filename}.png`; 
        document.body.appendChild(link); 
        link.click(); 
        document.body.removeChild(link);
        showToast("开始下载...", 'info');
    }, [showToast]);

    const handleView = useCallback((src: string, title: string) => {
        setViewingImage({src, title});
    }, []);

    return (
        <div className="bg-white rounded-2xl p-6 md:p-10 shadow-sm border border-stone-200 animate-fade-in min-h-[500px] relative">
            <h3 className="font-serif text-2xl font-bold text-stone-800 mb-6 border-l-4 border-pink-500 pl-4">灵感画廊 (Gallery)</h3>
            
            {loading && gallery.length === 0 ? (
                <GallerySkeleton />
            ) : gallery.length === 0 ? (
                <div className="text-center py-20 text-stone-400 bg-stone-50 rounded-xl border border-stone-100 border-dashed">
                    <div className="text-4xl mb-2">🎨</div>
                    <p>暂无保存的画作</p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mb-8">
                        {gallery.map((item) => (
                            <GalleryItem 
                                key={item.id} 
                                item={item} 
                                onDelete={handleDelete} 
                                onView={handleView} 
                                onDownload={handleDownload} 
                            />
                        ))}
                    </div>
                    
                    {hasMore && (
                        <div className="text-center pt-4 border-t border-stone-100">
                            <button 
                                onClick={handleLoadMore}
                                disabled={loading}
                                className="px-6 py-2 bg-stone-100 text-stone-600 rounded-full font-bold hover:bg-stone-200 transition-colors shadow-sm disabled:opacity-50"
                            >
                                {loading ? '加载中...' : '⬇️ 加载更多 (Load More)'}
                            </button>
                        </div>
                    )}
                </>
            )}

            {viewingImage && createPortal(
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md animate-fade-in p-4" onClick={() => setViewingImage(null)}>
                    <div className="relative max-w-4xl max-h-[90vh] w-full flex flex-col items-center" onClick={e => e.stopPropagation()}>
                        <button 
                            onClick={() => setViewingImage(null)}
                            className="absolute -top-12 right-0 text-white/70 hover:text-white p-2"
                        >
                            ✕ 关闭 (Close)
                        </button>
                        <img 
                            src={viewingImage.src} 
                            alt={viewingImage.title} 
                            className="max-h-[80vh] w-auto object-contain rounded-lg shadow-2xl border border-white/10" 
                        />
                        <div className="mt-4 flex gap-4">
                            <span className="text-white font-serif font-bold text-xl">{viewingImage.title}</span>
                            <button 
                                onClick={() => handleDownload(viewingImage.src, viewingImage.title)}
                                className="bg-white text-black px-4 py-1 rounded-full text-sm font-bold hover:bg-stone-200"
                            >
                                ⬇️ 下载原图
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
};

export default UserGallery;
