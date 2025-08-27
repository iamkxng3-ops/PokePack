import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Set } from '@shared/schema';

interface PackCardProps {
  pack: Set;
  featured?: boolean;
  onSelect: (packId: string) => void;
}

export function PackCard({ pack, featured = false, onSelect }: PackCardProps) {
  const handleClick = () => {
    onSelect(pack.id);
    
    // Smooth scroll to pack opening area
    const packOpeningArea = document.getElementById('pack-opening-area');
    if (packOpeningArea) {
      packOpeningArea.scrollIntoView({ 
        behavior: 'smooth',
        block: 'start'
      });
    }
  };

  if (featured) {
    return (
      <Card 
        className="group cursor-pointer hover-lift bg-card border-border hover:border-primary/50 transition-all duration-300"
        onClick={handleClick}
        data-testid={`pack-featured-${pack.id}`}
      >
        <div className="p-6">
          <div className="aspect-[3/4] bg-gradient-to-b from-primary/20 to-secondary rounded-lg mb-4 flex items-center justify-center relative overflow-hidden">
            {pack.images?.logo ? (
              <img 
                src={pack.images.logo} 
                alt={pack.name}
                className="w-full h-full object-contain p-4"
              />
            ) : (
              <>
                <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-600/20"></div>
                <div className="text-6xl text-primary relative z-10">⭐</div>
              </>
            )}
            {featured && (
              <div className="absolute top-2 right-2 bg-accent text-accent-foreground px-2 py-1 rounded text-xs font-bold">
                NEW
              </div>
            )}
          </div>
          <h3 className="text-xl font-semibold text-foreground mb-2">{pack.name}</h3>
          <p className="text-muted-foreground text-sm mb-4">
            From the {pack.series} series
          </p>
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold text-primary">{pack.total} cards</span>
            <div className="flex items-center space-x-1">
              <span className="text-2xl">🪙</span>
              <span className="text-accent font-semibold">100</span>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card 
      className="group cursor-pointer hover-lift bg-card border-border hover:border-primary/50 transition-all duration-300"
      onClick={handleClick}
      data-testid={`pack-${pack.id}`}
    >
      <div className="p-4">
        <div className="aspect-[3/4] bg-gradient-to-b from-muted to-secondary rounded-lg mb-3 flex items-center justify-center relative">
          {pack.images?.symbol ? (
            <img 
              src={pack.images.symbol} 
              alt={pack.name}
              className="w-12 h-12 object-contain"
            />
          ) : (
            <div className="text-3xl text-muted-foreground group-hover:text-primary transition-colors">
              📦
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-lg"></div>
        </div>
        <h3 className="text-sm font-semibold text-foreground mb-1 truncate">{pack.name}</h3>
        <p className="text-xs text-muted-foreground">{pack.total} cards</p>
      </div>
    </Card>
  );
}
