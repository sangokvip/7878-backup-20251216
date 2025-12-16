import React, { memo } from 'react';
import { DrawnCard } from '../../types';

interface PlayingCardProps {
    pos: number;
    title: string;
    card: DrawnCard | null;
    isFlipped: boolean;
    isSelected: boolean;
    theme: any;
    mode: 'auto' | 'manual';
    onClick: (pos: number) => void;
    size?: 'normal' | 'small' | 'tiny';
    customStyle?: React.CSSProperties;
}

const PlayingCard: React.FC<PlayingCardProps> = ({
    pos,
    title,
    card,
    isFlipped,
    isSelected,
    theme,
    mode,
    onClick,
    size = 'normal',
    customStyle
}) => {
    let borderClass = theme.placeholderBorder;
    if (card) {
        if (card.type === 'wands') { borderClass = 'border-orange-200'; }
        else if (card.type === 'cups') { borderClass = 'border-cyan-200'; }
        else if (card.type === 'swords') { borderClass = 'border-slate-200'; }
        else if (card.type === 'pentacles') { borderClass = 'border-emerald-200'; }
        else if (card.type === 'major') { borderClass = 'border-purple-200'; }
    }

    let widthClass = 'w-24 md:w-32';
    let textClass = 'text-[10px]';
    if (size === 'small') { widthClass = 'w-[clamp(4.25rem,18vw,5rem)] md:w-24'; textClass = 'text-[9px]'; }
    else if (size === 'tiny') { widthClass = 'w-[clamp(3.25rem,14vw,4rem)] md:w-20'; textClass = 'text-[8px]'; }

    const isSelectedStyle = isSelected ? `${theme.activeBorder} ring-4 ${theme.ringColor} scale-105 z-20` : '';

    return (
        <div className={`flex flex-col items-center ${widthClass} transition-all`} style={customStyle}>
            <div className={`${textClass} uppercase tracking-widest mb-1 font-bold border-b pb-1 text-center whitespace-normal min-h-[2.5em] flex items-end justify-center w-full text-white border-stone-300`}>
                {title}
            </div>
            <div className={`w-full aspect-[2/3] perspective-1000 group cursor-pointer relative ${isSelectedStyle}`} onClick={() => onClick(pos)}>
                {!isFlipped && mode === 'manual' && (
                    <div className={`absolute inset-0 z-20 bg-black/5 hover:bg-black/10 flex items-center justify-center rounded-lg border-2 border-dashed ${theme.placeholderBorder}`}>
                        <span className="bg-white/80 px-2 py-1 rounded-full text-xs font-bold text-stone-600 pointer-events-none">+</span>
                    </div>
                )}
                <div className={`relative w-full h-full text-center transition-transform duration-700 transform-style-3d shadow-lg rounded-lg ${isFlipped ? 'rotate-y-180' : ''}`}>
                    {/* Back of Card */}
                    <div
                        className={`absolute w-full h-full backface-hidden rounded-lg flex items-center justify-center border-2 ${theme.backBorder} overflow-hidden bg-gradient-to-br ${theme.backGradient} ${isFlipped ? 'pointer-events-none' : ''}`}
                        style={{
                            WebkitBackfaceVisibility: 'hidden',
                            backfaceVisibility: 'hidden',
                            WebkitTransform: 'rotateY(0deg) translateZ(0)',
                            transform: 'rotateY(0deg) translateZ(0)'
                        }}
                    >
                        <div className={`absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] ${theme.backPattern}`}></div>
                        <div className={`relative z-10 w-8 h-8 md:w-10 md:h-10 rounded-full border border-white/20 flex items-center justify-center backdrop-blur-sm bg-white/10 transition-opacity duration-300 ${isFlipped ? 'opacity-0' : 'opacity-100'}`}>
                            <span className={`text-sm md:text-base font-serif font-bold ${theme.iconColor}`}>{pos}</span>
                        </div>
                    </div>
                    
                    {/* Front of Card */}
                    <div
                        className={`absolute w-full h-full backface-hidden bg-white rounded-lg border ${borderClass} flex flex-col items-center justify-center shadow-inner p-1`}
                        style={{
                            WebkitBackfaceVisibility: 'hidden',
                            backfaceVisibility: 'hidden',
                            WebkitTransform: 'rotateY(180deg) translateZ(0)',
                            transform: 'rotateY(180deg) translateZ(0)'
                        }}
                    >
                        {card ? (
                            <div className="flex flex-col items-center justify-center h-full w-full text-center overflow-hidden">
                                <div className={`text-2xl md:text-4xl mb-1 transition-transform duration-500 ${card.isReversed ? 'rotate-180' : ''}`}>{card.icon}</div>
                                <div className="flex flex-col items-center w-full">
                                    <h4 className={`font-bold text-[10px] md:text-xs leading-tight truncate w-full ${card.isReversed ? 'text-rose-700' : 'text-stone-800'}`}>{card.name}</h4>
                                    {card.isReversed && (
                                        <span className="text-[8px] font-bold text-rose-600 border border-rose-200 px-1 rounded mt-0.5 bg-rose-50 uppercase">逆位</span>
                                    )}
                                </div>
                            </div>
                        ) : (<span className="text-stone-300">...</span>)}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default memo(PlayingCard);