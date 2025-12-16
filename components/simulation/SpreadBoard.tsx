
import React from 'react';
import PlayingCard from './PlayingCard';
import { DrawnCard } from '../../types';

interface SpreadBoardProps {
    spreadId: string;
    positions: { id: number; name: string }[];
    drawnCards: Record<number, DrawnCard | null>;
    flipped: Record<number, boolean>;
    selectedCardId: number | null;
    theme: any;
    mode: 'auto' | 'manual';
    onCardClick: (pos: number) => void;
}

const SpreadBoard: React.FC<SpreadBoardProps> = ({
    spreadId,
    positions,
    drawnCards,
    flipped,
    selectedCardId,
    theme,
    mode,
    onCardClick
}) => {
    // Helper to get position name safely
    const n = (id: number) => positions.find(p => p.id === id)?.name || "";

    const renderCard = (pos: number, customStyle?: React.CSSProperties, size: 'normal' | 'small' | 'tiny' = 'normal') => (
        <PlayingCard
            key={pos}
            pos={pos}
            title={n(pos)}
            card={drawnCards[pos] || null}
            isFlipped={flipped[pos]}
            isSelected={selectedCardId === pos}
            theme={theme}
            mode={mode}
            onClick={onCardClick}
            size={size}
            customStyle={customStyle}
        />
    );

    if (spreadId === 'holy_triangle') return (
        <div className="flex flex-col items-center w-full py-8">
            <div className="flex justify-center gap-12 md:gap-24 mb-6">
                {renderCard(2, {}, 'normal')}
                {renderCard(3, {}, 'normal')}
            </div>
            <div>{renderCard(1, {}, 'normal')}</div>
        </div>
    );

    if (spreadId === 'stock_pentagram') return (
        <div className="flex flex-col items-center w-full py-6">
            <div className="mb-4 relative z-20">{renderCard(5, {}, 'normal')}</div>
            <div className="flex justify-center gap-16 md:gap-32 w-full -mt-8 relative z-10">
                <div>{renderCard(2, {}, 'small')}</div>
                <div>{renderCard(4, {}, 'small')}</div>
            </div>
            <div className="-mt-8 relative z-20">{renderCard(1, {}, 'normal')}</div>
            <div className="mt-4">{renderCard(3, {}, 'small')}</div>
        </div>
    );

    if (spreadId === 'stock_cross') return (
        <div className="flex flex-col items-center justify-center w-full py-6">
            <div className="mb-4">{renderCard(2, {}, 'normal')}</div>
            <div className="flex gap-16 md:gap-32 my-2">
                {renderCard(1, {}, 'normal')}
                {renderCard(4, {}, 'normal')}
            </div>
            <div className="mt-4">{renderCard(3, {}, 'normal')}</div>
        </div>
    );

    if (spreadId === 'love_development') return (
        <div className="flex flex-col items-center w-full py-6">
            <div className="mb-4">{renderCard(2, {}, 'small')}</div>
            <div className="flex items-center justify-center gap-1 sm:gap-2 md:gap-6 px-1">
                <div>{renderCard(3, {}, 'tiny')}</div>
                <div>{renderCard(4, {}, 'tiny')}</div>
                <div className="transform rotate-45 z-10 origin-center mx-2 sm:mx-3 md:mx-6 scale-90 sm:scale-100">
                    {renderCard(6, {}, 'tiny')}
                </div>
                <div>{renderCard(5, {}, 'tiny')}</div>
            </div>
            <div className="mt-4 md:mt-8">{renderCard(1, {}, 'normal')}</div>
        </div>
    );

    if (spreadId === 'secret_crush') return (
        <div className="flex flex-col items-center w-full max-w-2xl mx-auto py-6">
            <div className="flex justify-center gap-6 md:gap-16 mb-4">
                {renderCard(1, {}, 'small')}
                {renderCard(4, {}, 'small')}
            </div>
            <div className="flex justify-center gap-3 md:gap-8 mb-4">
                {renderCard(2, {}, 'small')}
                {renderCard(3, {}, 'small')}
            </div>
            <div>{renderCard(5, {}, 'normal')}</div>
        </div>
    );

    if (spreadId === 'soccer_regular' || spreadId === 'soccer_knockout') return (
        <div className="w-full relative py-6 flex flex-col items-center">
            <div className="absolute inset-0 border-2 border-white/20 rounded-xl pointer-events-none mx-4 my-2">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-16 border-b-2 border-l-2 border-r-2 border-white/20 rounded-b-lg"></div>
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-32 h-16 border-t-2 border-l-2 border-r-2 border-white/20 rounded-t-lg"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full border-t-2 border-white/10"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-24 border-2 border-white/10 rounded-full"></div>
            </div>
            <div className="mb-8 z-10">{renderCard(1, {}, 'normal')}</div>
            <div className="flex justify-center gap-4 md:gap-12 w-full px-2 md:px-8 z-10 mb-8">
                <div className="flex flex-col gap-4">
                    <div className="text-center text-white/50 text-xs font-bold uppercase tracking-widest mb-1">Home Team</div>
                    <div className="flex gap-2">
                        {renderCard(2, {}, 'tiny')}
                        {renderCard(3, {}, 'tiny')}
                    </div>
                    {spreadId === 'soccer_knockout' && (
                        <div className="flex gap-2 mt-2">
                            {renderCard(6, {}, 'tiny')}
                            {renderCard(8, {}, 'tiny')}
                        </div>
                    )}
                </div>
                <div className="flex flex-col gap-4">
                    <div className="text-center text-white/50 text-xs font-bold uppercase tracking-widest mb-1">Away Team</div>
                    <div className="flex gap-2">
                        {renderCard(4, {}, 'tiny')}
                        {renderCard(5, {}, 'tiny')}
                    </div>
                    {spreadId === 'soccer_knockout' && (
                        <div className="flex gap-2 mt-2">
                            {renderCard(7, {}, 'tiny')}
                            {renderCard(9, {}, 'tiny')}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );

    if (spreadId === 'two_choices') return (
        <div className="flex flex-col items-center w-full max-w-3xl mx-auto py-6">
            <div className="flex justify-center gap-3 md:gap-12 mb-6 w-full">
                <div className="flex flex-col gap-2 items-center bg-black/10 rounded-xl p-2 border border-white/5">
                    <span className="text-xs font-bold text-white/60 mb-1 border-b border-white/10 pb-1 w-full text-center">选择 A</span>
                    {renderCard(4, {}, 'small')}
                    {renderCard(3, {}, 'small')}
                    {renderCard(2, {}, 'small')}
                </div>
                <div className="flex flex-col gap-2 items-center bg-black/10 rounded-xl p-2 border border-white/5">
                    <span className="text-xs font-bold text-white/60 mb-1 border-b border-white/10 pb-1 w-full text-center">选择 B</span>
                    {renderCard(7, {}, 'small')}
                    {renderCard(6, {}, 'small')}
                    {renderCard(5, {}, 'small')}
                </div>
            </div>
            <div className="mt-2 relative z-10 flex flex-col items-center">
                <div className="text-white/20 text-xl mb-1">▲</div>
                {renderCard(1, {}, 'normal')}
            </div>
        </div>
    );

    if (spreadId === 'object_search_7') return (
        <div className="flex flex-col items-center w-full py-6 space-y-4">
            <div className="flex justify-center gap-20 md:gap-48 relative">
                <div className="mt-0">{renderCard(1, {}, 'normal')}</div>
                <div className="mt-0">{renderCard(7, {}, 'normal')}</div>
            </div>
            <div className="flex justify-center gap-12 md:gap-24 relative -mt-4">
                <div className="mt-0">{renderCard(2, {}, 'normal')}</div>
                <div className="mt-0">{renderCard(6, {}, 'normal')}</div>
            </div>
            <div className="flex justify-center gap-4 md:gap-8 relative -mt-4">
                <div className="mt-0">{renderCard(3, {}, 'normal')}</div>
                <div className="mt-0">{renderCard(5, {}, 'normal')}</div>
            </div>
            <div className="relative -mt-4">
                {renderCard(4, {}, 'normal')}
            </div>
        </div>
    );

    if (spreadId === 'development_trend') return (
        <div className="flex flex-col items-center w-full py-6">
            <div className="mb-8 relative z-10">
                {renderCard(1, {}, 'normal')}
            </div>
            <div className="flex justify-center gap-2 md:gap-4 flex-wrap w-full px-2">
                {renderCard(2, {}, 'small')}
                {renderCard(3, {}, 'small')}
                {renderCard(4, {}, 'small')}
                {renderCard(5, {}, 'small')}
            </div>
        </div>
    );

    // Default Layout
    return (
        <div className="flex flex-wrap justify-center gap-4 py-8">
            {positions.map(pos => (
                <div key={pos.id}>{renderCard(pos.id, {}, 'normal')}</div>
            ))}
        </div>
    );
};

export default SpreadBoard;
