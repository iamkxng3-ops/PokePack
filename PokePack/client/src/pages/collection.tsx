import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useState } from 'react';
import type { UserCollection, Card as PokemonCard } from '@shared/schema';

interface CollectionItem extends UserCollection {
  card: PokemonCard;
}

export default function Collection() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRarity, setSelectedRarity] = useState('all');
  const [sortBy, setSortBy] = useState('recent');

  const { data: collectionData, isLoading } = useQuery<{ data: CollectionItem[] }>({
    queryKey: ['/api/collection'],
  });

  const { data: statsData } = useQuery<{ data: { totalCards: number; uniqueCards: number; rareCards: number; totalValue: number } }>({
    queryKey: ['/api/collection/stats'],
  });

  const filteredAndSortedCollection = (collectionData?.data || [])
    .filter(item => {
      const matchesSearch = item.card.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesRarity = selectedRarity === 'all' || item.card.rarity === selectedRarity;
      return matchesSearch && matchesRarity;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.card.name.localeCompare(b.card.name);
        case 'rarity':
          return (a.card.rarity || 'Common').localeCompare(b.card.rarity || 'Common');
        case 'recent':
        default:
          return new Date(b.acquiredAt!).getTime() - new Date(a.acquiredAt!).getTime();
      }
    });

  const rarities = Array.from(new Set(collectionData?.data.map(item => item.card.rarity).filter(Boolean) || []));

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
        return 'border-yellow-400 shadow-lg shadow-yellow-400/20';
      default:
        return 'border-muted-foreground';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 glass-effect px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <span className="text-primary-foreground text-lg">🎴</span>
            </div>
            <h1 className="text-xl font-bold text-foreground">PokeCard Vault</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <Button 
              variant="outline"
              onClick={() => window.location.hash = ''}
              data-testid="button-back-home"
            >
              <span className="mr-2">←</span>
              Back to Packs
            </Button>
            <Button className="bg-primary text-primary-foreground px-6 py-2 rounded-lg font-medium hover:bg-primary/90">
              <span className="mr-2">🪙</span>
              <span>{statsData?.data.totalValue?.toFixed(0) || '0'}</span>
            </Button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4">My Collection</h1>
          <p className="text-xl text-muted-foreground">Your complete Pokemon card collection</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
          <Card className="bg-card border-border p-6 text-center">
            <div className="text-3xl font-bold text-foreground mb-2">
              {statsData?.data.totalCards || 0}
            </div>
            <div className="text-sm text-muted-foreground">Total Cards</div>
          </Card>
          <Card className="bg-card border-border p-6 text-center">
            <div className="text-3xl font-bold text-foreground mb-2">
              {statsData?.data.uniqueCards || 0}
            </div>
            <div className="text-sm text-muted-foreground">Unique Cards</div>
          </Card>
          <Card className="bg-card border-border p-6 text-center">
            <div className="text-3xl font-bold text-accent mb-2">
              {statsData?.data.rareCards || 0}
            </div>
            <div className="text-sm text-muted-foreground">Rare Cards</div>
          </Card>
          <Card className="bg-card border-border p-6 text-center">
            <div className="text-3xl font-bold text-accent mb-2">
              ${statsData?.data.totalValue?.toFixed(2) || '0.00'}
            </div>
            <div className="text-sm text-muted-foreground">Total Value</div>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1">
            <Input
              placeholder="Search cards..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-input border-border"
              data-testid="input-search-cards"
            />
          </div>
          <Select value={selectedRarity} onValueChange={setSelectedRarity}>
            <SelectTrigger className="w-full md:w-48 bg-input border-border">
              <SelectValue placeholder="Filter by rarity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Rarities</SelectItem>
              {rarities.map(rarity => (
                <SelectItem key={rarity} value={rarity!}>{rarity}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full md:w-48 bg-input border-border">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Recently Added</SelectItem>
              <SelectItem value="name">Name A-Z</SelectItem>
              <SelectItem value="rarity">Rarity</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Collection Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="aspect-[2/3] bg-muted rounded-lg mb-2"></div>
                <div className="h-4 bg-muted rounded mb-1"></div>
                <div className="h-3 bg-muted rounded"></div>
              </div>
            ))}
          </div>
        ) : filteredAndSortedCollection.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {filteredAndSortedCollection.map((item, index) => (
              <div key={`${item.id}-${index}`} className="group">
                <div className={`aspect-[2/3] rounded-lg border-2 ${getRarityColor(item.card.rarity)} overflow-hidden hover:scale-105 transition-transform duration-200 cursor-pointer relative`}>
                  {item.card.images?.large ? (
                    <img 
                      src={item.card.images.large} 
                      alt={item.card.name}
                      className="w-full h-full object-cover"
                      data-testid={`card-image-${item.card.id}`}
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-b from-muted to-secondary flex items-center justify-center">
                      <span className="text-6xl">🎴</span>
                    </div>
                  )}
                  
                  {/* Quantity Badge */}
                  {item.quantity && item.quantity > 1 && (
                    <div className="absolute top-2 right-2 bg-accent text-accent-foreground w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">
                      {item.quantity}
                    </div>
                  )}
                  
                  {/* Rarity Indicator */}
                  {item.card.rarity && ['Ultra Rare', 'Secret Rare'].includes(item.card.rarity) && (
                    <div className="absolute top-2 left-2 w-3 h-3 rounded-full bg-yellow-400 animate-pulse"></div>
                  )}
                </div>
                
                <div className="mt-2">
                  <h3 className="text-sm font-semibold text-foreground truncate" data-testid={`card-name-${item.card.id}`}>
                    {item.card.name}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {item.card.rarity || 'Common'}
                  </p>
                  {item.card.hp && (
                    <p className="text-xs text-muted-foreground">HP: {item.card.hp}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="text-8xl mb-4">📦</div>
            <h3 className="text-2xl font-bold text-foreground mb-2">No Cards Found</h3>
            <p className="text-muted-foreground mb-6">
              {collectionData?.data.length === 0 
                ? "Your collection is empty. Open some packs to start collecting!"
                : "No cards match your current filters. Try adjusting your search."
              }
            </p>
            {collectionData?.data.length === 0 && (
              <Button 
                onClick={() => window.location.hash = ''}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <span className="mr-2">🎁</span>
                Open Your First Pack
              </Button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
