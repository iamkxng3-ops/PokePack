import { useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { CardReveal } from './card-reveal';
import { usePackOpening } from '@/hooks/use-pack-opening';
import { useQuery } from '@tanstack/react-query';
import type { Set } from '@shared/schema';

interface PackOpeningAreaProps {
  isExpanded: boolean;
  onViewDeck: () => void;
  onChooseDifferentPack: () => void;
}

export function PackOpeningArea({ isExpanded, onViewDeck, onChooseDifferentPack }: PackOpeningAreaProps) {
  const {
    selectedPackId,
    isOpening,
    isRevealing,
    revealedCards,
    dragProgress,
    startDrag,
    updateDrag,
    completeDrag,
    openAnotherPack,
    isLoading,
  } = usePackOpening();

  const packRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startY = useRef(0);

  const { data: selectedPack } = useQuery<{ data: Set }>({
    queryKey: ['/api/sets', selectedPackId],
    enabled: !!selectedPackId,
  });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !packRef.current) return;
      
      const deltaY = e.clientY - startY.current;
      const progress = Math.max(0, deltaY / 150); // 150px drag distance for full open
      updateDrag(progress);
    };

    const handleMouseUp = () => {
      if (isDragging.current) {
        isDragging.current = false;
        completeDrag();
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging.current || !packRef.current) return;
      
      const touch = e.touches[0];
      const deltaY = touch.clientY - startY.current;
      const progress = Math.max(0, deltaY / 150);
      updateDrag(progress);
    };

    const handleTouchEnd = () => {
      if (isDragging.current) {
        isDragging.current = false;
        completeDrag();
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleTouchEnd);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
    };
  }, [updateDrag, completeDrag]);

  const handlePackMouseDown = (e: React.MouseEvent) => {
    if (isOpening || isRevealing) return;
    
    isDragging.current = true;
    startY.current = e.clientY;
    startDrag();
  };

  const handlePackTouchStart = (e: React.TouchEvent) => {
    if (isOpening || isRevealing) return;
    
    isDragging.current = true;
    startY.current = e.touches[0].clientY;
    startDrag();
  };

  if (!isExpanded || !selectedPack) {
    return (
      <div 
        id="pack-opening-area"
        className="pack-opening-collapsed bg-gradient-to-b from-secondary/50 to-background"
      />
    );
  }

  return (
    <div 
      id="pack-opening-area"
      className="pack-opening-expanded bg-gradient-to-b from-secondary/50 to-background"
    >
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-2">
            {selectedPack.data.name}
          </h2>
          <p className="text-muted-foreground">
            {!isRevealing ? "Drag the pack down to open and reveal your cards" : "Your Cards"}
          </p>
        </div>
        
        {!isRevealing ? (
          <div className="flex justify-center mb-8">
            <div 
              ref={packRef}
              className={`relative select-none ${!isOpening ? 'cursor-grab active:cursor-grabbing' : ''}`}
              onMouseDown={handlePackMouseDown}
              onTouchStart={handlePackTouchStart}
              style={{
                transform: `translateY(${dragProgress * 50}px) scale(${1 - dragProgress * 0.1})`,
                transition: isDragging.current ? 'none' : 'transform 0.3s ease',
              }}
              data-testid="pack-to-open"
            >
              {/* Pack image with glow effect */}
              <div className={`w-64 h-80 bg-gradient-to-b from-primary/20 to-primary/40 rounded-xl flex items-center justify-center relative overflow-hidden ${!isOpening ? 'pack-glow animate-pulse-glow' : ''}`}>
                {selectedPack.data.images?.logo ? (
                  <img 
                    src={selectedPack.data.images.logo} 
                    alt={selectedPack.data.name}
                    className="w-full h-full object-contain p-8"
                  />
                ) : (
                  <div className="text-6xl text-primary">🎁</div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-xl"></div>
                
                {/* Drag progress indicator */}
                {dragProgress > 0 && (
                  <div 
                    className="absolute bottom-0 left-0 right-0 bg-primary/60 transition-all"
                    style={{ height: `${dragProgress * 100}%` }}
                  />
                )}
              </div>
              
              {isOpening && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Card Reveal Area */}
            <div className="mb-8">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                {revealedCards.map((card, index) => (
                  <CardReveal 
                    key={`${card.id}-${index}`}
                    card={card}
                    index={index}
                  />
                ))}
              </div>
              
              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  onClick={openAnotherPack}
                  disabled={isLoading}
                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                  data-testid="button-open-another-pack"
                >
                  <span className="mr-2">🔄</span>
                  Open Another Pack
                </Button>
                <Button 
                  onClick={onViewDeck}
                  variant="secondary"
                  className="bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  data-testid="button-view-deck"
                >
                  <span className="mr-2">📚</span>
                  View My Deck
                </Button>
                <Button 
                  onClick={onChooseDifferentPack}
                  variant="outline"
                  className="bg-muted text-muted-foreground hover:bg-muted/80"
                  data-testid="button-choose-different-pack"
                >
                  <span className="mr-2">←</span>
                  Choose Different Pack
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
