import React from 'react';
import { createPortal } from 'react-dom';
import { FULL_DECK } from '../../data/tarot-base';
import { Card } from '../../types';

interface CardSelectorModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (card: Card) => void;
    filter: string;
    setFilter: (f: string) => void;
    manualReversal: boolean;
    setManualReversal: (b: boolean) => void;
}

const CardSelectorModal: React.FC<CardSelectorModalProps> = ({ 
    isOpen, onClose, onSelect, filter, setFilter, manualReversal, setManualReversal 
}) => {
    if (!isOpen) return null;

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
           <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
              <div className="p-4 border-b border-stone-100 flex justify-between items-center bg-stone-50">
                  <h3 className="font-bold text-lg text-stone-800">选择一张牌</h3>
                  <button onClick={onClose} className="w-8 h-8 rounded-full bg-stone-200 text-stone-500 hover:bg-stone-300">✕</button>
              </div>
              <div className="p-4 bg-stone-100 flex gap-4 items-center overflow-x-auto">
                  <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-2 rounded-lg border border-stone-300 text-sm focus:ring-2 focus:ring-purple-500 outline-none">
                      <option value="all">全部牌组</option>
                      <option value="major">大阿卡纳</option>
                      <option value="wands">权杖 (火)</option>
                      <option value="cups">圣杯 (水)</option>
                      <option value="swords">宝剑 (风)</option>
                      <option value="pentacles">星币 (土)</option>
                  </select>
                  <label className="flex items-center gap-2 text-sm font-bold text-stone-600 cursor-pointer select-none bg-white px-3 py-2 rounded-lg border border-stone-200 hover:border-purple-300">
                      <input type="checkbox" checked={manualReversal} onChange={(e) => setManualReversal(e.target.checked)} className="w-4 h-4 text-purple-600 rounded focus:ring-purple-500"/>
                      <span>逆位 (Reversed)</span>
                  </label>
              </div>
              <div className="flex-grow overflow-y-auto p-4 bg-stone-50 grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
                  {FULL_DECK.filter(c => filter === 'all' || c.type === filter).map(card => (
                      <button key={card.id} onClick={() => onSelect(card)} className="flex flex-col items-center gap-1 p-2 rounded border border-stone-200 bg-white hover:border-purple-400 hover:shadow-md transition-all group">
                          <div className={`text-2xl transform transition-transform ${manualReversal ? 'rotate-180' : ''}`}>{card.icon}</div>
                          <div className="text-[10px] font-bold text-stone-600 leading-tight text-center">{card.name}</div>
                      </button>
                  ))}
              </div>
           </div>
        </div>,
        document.body
    );
};

export default CardSelectorModal;