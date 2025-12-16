
import React, { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

const isChunkLoadError = (error: any) => {
  const msg = typeof error === 'string' ? error : String(error?.message || error || '');
  const name = typeof error === 'object' && error ? String((error as any).name || '') : '';
  return (
    name === 'ChunkLoadError' ||
    msg.includes('dynamically imported module') ||
    msg.includes('Loading chunk') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('not a valid JavaScript MIME type') ||
    msg.includes('JavaScript MIME type') ||
    msg.includes('text/html')
  );
};

const reloadOnce = () => {
  const storageKey = 'app_reload_lock';
  const now = Date.now();
  const lastReload = parseInt(sessionStorage.getItem(storageKey) || '0');
  if (now - lastReload > 10000) {
    sessionStorage.setItem(storageKey, now.toString());
    window.location.reload();
    return true;
  }
  return false;
};

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  handleRefresh = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const isChunkError = isChunkLoadError(this.state.error);

      if (isChunkError) {
          if (reloadOnce()) {
              return (
                <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-center bg-stone-50 rounded-2xl border border-stone-200 m-4 animate-fade-in">
                  <div className="text-6xl mb-4">🚀</div>
                  <h2 className="text-2xl font-serif font-bold text-stone-800 mb-2">发现新版本</h2>
                  <p className="text-stone-500 mb-6 max-w-md">
                    系统已更新，正在为您自动刷新页面以获取最新资源…
                  </p>
                </div>
              );
          }
          return (
            <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-center bg-stone-50 rounded-2xl border border-stone-200 m-4 animate-fade-in">
              <div className="text-6xl mb-4">🚀</div>
              <h2 className="text-2xl font-serif font-bold text-stone-800 mb-2">发现新版本</h2>
              <p className="text-stone-500 mb-6 max-w-md">
                系统已更新，为了确保您的体验，我们需要重新加载页面以获取最新的魔法资源。
              </p>
              <button
                onClick={this.handleRefresh}
                className="px-6 py-3 bg-purple-600 text-white rounded-xl font-bold hover:bg-purple-700 transition-colors shadow-lg flex items-center gap-2 mx-auto animate-pulse"
              >
                <span>🔄</span> 立即更新 (Update)
              </button>
            </div>
          );
      }

      // Default Generic Error UI
      return (
        <div className="min-h-[50vh] flex flex-col items-center justify-center p-8 text-center bg-stone-50 rounded-2xl border border-stone-200 m-4">
          <div className="text-6xl mb-4 transform rotate-180">🙃</div>
          <h2 className="text-2xl font-serif font-bold text-stone-800 mb-2">命运之轮暂时卡住了</h2>
          <p className="text-stone-500 mb-6 max-w-md">
            页面遇到了一些未知的魔法波动。请尝试刷新页面重试。<br/>
            <span className="text-xs font-mono bg-red-50 text-red-500 px-2 py-1 rounded mt-2 inline-block">
                {this.state.error?.message || 'Unknown Error'}
            </span>
          </p>
          <button
            onClick={this.handleRefresh}
            className="px-6 py-2 bg-stone-800 text-white rounded-lg font-bold hover:bg-stone-700 transition-colors shadow-lg"
          >
            刷新页面 (Refresh)
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
