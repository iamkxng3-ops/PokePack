import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PackCard } from '@/components/pack-card';
import { PackOpeningArea } from '@/components/pack-opening-area';
import { usePackOpening } from '@/hooks/use-pack-opening';
import { apiRequest } from '@/lib/queryClient';
import type { Set } from '@shared/schema';

export default function Home() {
  const [isInitialized, setIsInitialized] = useState(false);
  const queryClient = useQueryClient();
  
  const {
    selectedPackId,
    selectPack,
    resetPackOpening,
  } = usePackOpening();

  // Initialize data with sample Pokemon cards
  const initializeMutation = useMutation({
    mutationFn: async () => {
      // Initialize sample data from our backend
      const response = await apiRequest('POST', '/api/init');
      const result = await response.json();
      console.log('Initialized:', result);
      return result;
    },
    onSuccess: () => {
      setIsInitialized(true);
      queryClient.invalidateQueries({ queryKey: ['/api/sets'] });
      queryClient.invalidateQueries({ queryKey: ['/api/sets/featured'] });
    },
    onError: (error) => {
      console.error('Failed to initialize data:', error);
      setIsInitialized(true); // Still mark as initialized to show the UI
    },
  });

  // Fetch sets data
  const { data: setsData, isLoading: setsLoading } = useQuery<{ data: Set[] }>({
    queryKey: ['/api/sets'],
    enabled: isInitialized,
  });

  const { data: featuredSetsData, isLoading: featuredLoading } = useQuery<{ data: Set[] }>({
    queryKey: ['/api/sets/featured'],
    enabled: isInitialized,
  });

  const { data: collectionStats } = useQuery<{ data: { totalCards: number; uniqueCards: number; rareCards: number; totalValue: number } }>({
    queryKey: ['/api/collection/stats'],
    enabled: isInitialized,
  });

  const { data: recentCollection } = useQuery<{ data: Array<{ card: any; quantity: number }> }>({
    queryKey: ['/api/collection'],
    enabled: isInitialized,
  });

  useEffect(() => {
    if (!isInitialized && !initializeMutation.isPending) {
      initializeMutation.mutate();
    }
  }, [isInitialized, initializeMutation]);

  const handleViewDeck = () => {
    const collectionSection = document.getElementById('collection');
    if (collectionSection) {
      collectionSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleChooseDifferentPack = () => {
    resetPackOpening();
    const packsSection = document.getElementById('packs');
    if (packsSection) {
      packsSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const recentCards = recentCollection?.data.slice(0, 6) || [];

  if (initializeMutation.isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Loading Pokemon Cards...</h2>
          <p className="text-muted-foreground">Fetching the latest card data from Pokemon TCG API</p>
        </div>
      </div>
    );
  }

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
          
          <div className="hidden md:flex items-center space-x-8">
            <a href="#packs" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
              Packs
            </a>
            <a href="#collection" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
              My Deck
            </a>
            <a 
              href="/admin" 
              className="text-xs text-muted-foreground/50 hover:text-muted-foreground transition-colors"
              title="Admin Dashboard"
            >
              ⚙️
            </a>
            <Button className="bg-primary text-primary-foreground px-6 py-2 rounded-lg font-medium hover:bg-primary/90">
              <span className="mr-2">🪙</span>
              <span>{collectionStats?.data.totalValue?.toFixed(0) || '0'}</span>
            </Button>
          </div>
          
          <Button variant="ghost" className="md:hidden text-foreground">
            <span className="text-xl">☰</span>
          </Button>
        </div>
      </nav>

      {/* Pack Opening Area */}
      <PackOpeningArea 
        isExpanded={!!selectedPackId}
        onViewDeck={handleViewDeck}
        onChooseDifferentPack={handleChooseDifferentPack}
      />

      {/* Main Content */}
      <main>
        {/* Featured Packs Section */}
        <section className="py-16 px-6">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl font-bold text-foreground mb-4">Featured Packs</h2>
              <p className="text-xl text-muted-foreground">Discover the latest and most popular card packs</p>
            </div>
            
            {featuredLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[1, 2, 3].map(i => (
                  <div key={i} className="bg-card rounded-xl p-6 border border-border animate-pulse">
                    <div className="aspect-[3/4] bg-muted rounded-lg mb-4"></div>
                    <div className="h-6 bg-muted rounded mb-2"></div>
                    <div className="h-4 bg-muted rounded mb-4"></div>
                    <div className="flex justify-between">
                      <div className="h-8 w-20 bg-muted rounded"></div>
                      <div className="h-6 w-16 bg-muted rounded"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {featuredSetsData?.data.map(pack => (
                  <PackCard 
                    key={pack.id}
                    pack={pack}
                    featured
                    onSelect={selectPack}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
        
        {/* All Packs Grid Section */}
        <section id="packs" className="py-16 px-6 bg-secondary/30">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-12">
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-2">All Packs</h2>
                <p className="text-muted-foreground">Choose from our complete collection</p>
              </div>
            </div>
            
            {setsLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="bg-card rounded-lg p-4 border border-border animate-pulse">
                    <div className="aspect-[3/4] bg-muted rounded-lg mb-3"></div>
                    <div className="h-4 bg-muted rounded mb-1"></div>
                    <div className="h-3 bg-muted rounded"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
                {setsData?.data.map(pack => (
                  <PackCard 
                    key={pack.id}
                    pack={pack}
                    onSelect={selectPack}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
        
        {/* Collection Preview Section */}
        <section id="collection" className="py-16 px-6">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-12">
              <div>
                <h2 className="text-3xl font-bold text-foreground mb-2">My Collection</h2>
                <p className="text-muted-foreground">Your personal deck and card collection</p>
              </div>
              
              <Button 
                className="bg-primary text-primary-foreground px-6 py-3 rounded-lg font-medium hover:bg-primary/90"
                onClick={() => window.location.hash = 'collection'}
              >
                <span className="mr-2">🔗</span>
                View Full Collection
              </Button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Collection Stats */}
              <div className="lg:col-span-1">
                <Card className="bg-card border-border p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-6">Collection Stats</h3>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Total Cards</span>
                      <span className="text-2xl font-bold text-foreground">
                        {collectionStats?.data.totalCards || 0}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Unique Cards</span>
                      <span className="text-2xl font-bold text-foreground">
                        {collectionStats?.data.uniqueCards || 0}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Rare Cards</span>
                      <span className="text-2xl font-bold text-accent">
                        {collectionStats?.data.rareCards || 0}
                      </span>
                    </div>
                  </div>
                  
                  <div className="mt-6 pt-4 border-t border-border">
                    <div className="text-sm text-muted-foreground mb-2">Collection Value</div>
                    <div className="text-3xl font-bold text-accent">
                      ${collectionStats?.data.totalValue?.toFixed(2) || '0.00'}
                    </div>
                  </div>
                </Card>
              </div>
              
              {/* Recent Cards */}
              <div className="lg:col-span-2">
                <Card className="bg-card border-border p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-6">Recently Acquired</h3>
                  
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
                    {recentCards.length > 0 ? (
                      recentCards.map((item, index) => (
                        <div key={`${item.card.id}-${index}`} className="group cursor-pointer">
                          <div className="aspect-[2/3] bg-gradient-to-b from-muted to-secondary rounded-lg border-2 border-border hover:border-primary/50 transition-all relative overflow-hidden">
                            {item.card.images?.small ? (
                              <img 
                                src={item.card.images.small} 
                                alt={item.card.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <span className="text-4xl">🎴</span>
                              </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                            <div className="absolute bottom-1 left-1 right-1">
                              <div className="text-xs font-bold text-white truncate">
                                {item.card.name}
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-gray-300">
                                  {item.card.rarity || 'Common'}
                                </span>
                                <div className="w-2 h-2 rounded-full bg-accent"></div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="col-span-full text-center py-8">
                        <span className="text-6xl mb-4 block">📦</span>
                        <p className="text-muted-foreground">No cards yet! Open some packs to start your collection.</p>
                      </div>
                    )}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-secondary/50 border-t border-border py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <span className="text-primary-foreground">🎴</span>
                </div>
                <h3 className="text-lg font-bold text-foreground">PokeCard Vault</h3>
              </div>
              <p className="text-muted-foreground mb-4">
                The ultimate Pokemon TCG pack opening experience. Collect, trade, and battle with authentic Pokemon cards.
              </p>
            </div>
          </div>
          
          <div className="border-t border-border mt-8 pt-8 text-center">
            <p className="text-muted-foreground">
              © 2024 PokeCard Vault. All rights reserved. Pokemon and related characters are trademarks of Nintendo.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
