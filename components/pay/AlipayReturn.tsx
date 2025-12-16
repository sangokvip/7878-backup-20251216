import React, { useEffect, useState } from 'react';
import CelebrationOverlay from '../ui/CelebrationOverlay';

const AlipayReturn: React.FC = () => {
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    const payload = {
      type: 'ALIPAY_RETURN',
      ts: Date.now(),
      href: url.toString(),
      search: url.search,
      out_trade_no: url.searchParams.get('out_trade_no') || url.searchParams.get('outTradeNo') || null,
      trade_no: url.searchParams.get('trade_no') || url.searchParams.get('tradeNo') || null,
      total_amount: url.searchParams.get('total_amount') || url.searchParams.get('totalAmount') || null,
      result: url.searchParams.get('result') || null,
    };

    try {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(payload, window.location.origin);
      }
    } catch {
    }

    setClosing(true);
    const t = window.setTimeout(() => {
      try {
        window.close();
      } catch {
      }

      setClosing(false);
    }, 550);

    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="min-h-[50vh] flex items-center justify-center">
      <CelebrationOverlay
        open
        variant="recharge"
        title={closing ? '支付完成，正在返回...' : '支付完成'}
        subtitle={closing ? '正在安全地跳回充值中心，并同步到账信息。' : '你可以关闭此窗口，返回原页面查看余额与 VIP 状态。'}
        showClose={!closing}
        busy={closing}
        onClose={() => {
          try {
            window.close();
          } catch {
          }
        }}
      />
    </div>
  );
};

export default AlipayReturn;
