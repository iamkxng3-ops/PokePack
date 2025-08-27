import { useState } from 'react';
import { Card } from '@/components/ui/card';
import type { Card as PokemonCard } from '@shared/schema';

interface CardRevealProps {
  card: PokemonCard;
  index: number;
  isRevealed?: boolean;
}

export function CardReveal({ card, index, isRevealed = false }: CardRevealProps) {
  const [flipped, setFlipped] = useState(isRevealed);

  const handleFlip = () => {
    setFlipped(!flipped);
  };

  const getRarityColor = (rarity?: string | null) => {
    if (!rarity) return 'border-muted-foreground';
    
    switch (rarity.toLowerCase()) {
      case 'common':
        return 'border-gray-400';
      case 'uncommon':
        return 'border-green-400';
      case 'rare':
        return 'border-blue-400';
      case 'rare holo':
      case 'holorare':
        return 'border-purple-400';
      case 'ultra rare':
      case 'secret rare':
        return 'border-yellow-400 rare-glow';
      default:
        return 'border-muted-foreground';
    }
  };

  const getRarityGlow = (rarity?: string | null) => {
    if (!rarity) return '';
    
    const lowerRarity = rarity.toLowerCase();
    if (lowerRarity.includes('ultra') || lowerRarity.includes('secret')) {
      return 'animate-pulse-glow';
    }
    return '';
  };

  return (
    <div 
      className={`card-flip w-full aspect-[2/3] relative cursor-pointer ${flipped ? 'flipped' : ''}`}
      onClick={handleFlip}
      style={{ 
        animationDelay: `${index * 200}ms`,
        transformStyle: 'preserve-3d',
        transition: 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)',
      }}
      data-testid={`card-${card.id}`}
    >
      {/* Card Back */}
      <div className="card-back absolute inset-0 bg-gradient-to-b from-blue-900 to-blue-700 rounded-lg border-2 border-border flex items-center justify-center">
        <div className="w-16 h-16 bg-yellow-400 rounded-full flex items-center justify-center">
          <div className="w-12 h-12 bg-blue-800 rounded-full flex items-center justify-center">
            <div className="w-8 h-8 bg-red-500 rounded-full"></div>
          </div>
        </div>
      </div>

      {/* Card Front */}
      <div className={`card-front absolute inset-0 rounded-lg border-2 ${getRarityColor(card.rarity)} ${getRarityGlow(card.rarity)}`}>
        <div className="w-full h-full bg-white rounded-lg overflow-hidden">
          {card.images?.large ? (
            <img 
              src={card.images.large} 
              alt={card.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-b from-white to-gray-100 p-4">
              <div className="text-black text-sm font-bold mb-2">{card.name}</div>
              <div className="w-full h-24 bg-gray-200 rounded mb-2 flex items-center justify-center">
                <span className="text-gray-500 text-4xl">🎴</span>
              </div>
              {card.hp && (
                <div className="text-black text-xs">HP: {card.hp}</div>
              )}
              {card.types && card.types.length > 0 && (
                <div className="text-black text-xs mt-1">
                  Type: {card.types.join(', ')}
                </div>
              )}
              {card.rarity && (
                <div className="text-black text-xs mt-1 font-semibold">
                  {card.rarity}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
