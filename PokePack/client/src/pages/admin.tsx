import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import type { User, Set, Card as PokemonCard, PackSeed } from '@shared/schema';

const ADMIN_KEY = 'admin123';

const apiRequest = async (method: string, url: string, data?: any) => {
  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Key': ADMIN_KEY,
    },
    body: data ? JSON.stringify(data) : undefined,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `${response.status} ${response.statusText}`);
  }

  return response.json();
};

export default function Admin() {
  const [selectedUserId, setSelectedUserId] = useState('');
  const [coinAmount, setCoinAmount] = useState(100);
  const [selectedSetId, setSelectedSetId] = useState('');
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch users
  const { data: usersData, isLoading: usersLoading } = useQuery<{ data: User[] }>({
    queryKey: ['/api/admin/users'],
    queryFn: () => apiRequest('GET', '/api/admin/users'),
  });

  // Fetch sets for pack seeding
  const { data: setsData } = useQuery<{ data: Set[] }>({
    queryKey: ['/api/sets'],
  });

  // Fetch cards for selected set
  const { data: cardsData } = useQuery<{ data: PokemonCard[] }>({
    queryKey: ['/api/sets', selectedSetId, 'cards'],
    queryFn: () => apiRequest('GET', `/api/sets/${selectedSetId}/cards`),
    enabled: !!selectedSetId,
  });

  // Fetch active pack seeds
  const { data: packSeedsData, isLoading: seedsLoading } = useQuery<{ data: PackSeed[] }>({
    queryKey: ['/api/admin/pack-seeds'],
    queryFn: () => apiRequest('GET', '/api/admin/pack-seeds'),
  });

  // Update user coins mutation
  const updateCoinsMutation = useMutation({
    mutationFn: ({ userId, coins }: { userId: string; coins: number }) =>
      apiRequest('PUT', `/api/admin/users/${userId}/coins`, { coins }),
    onSuccess: () => {
      toast({ title: 'Success', description: 'User coins updated successfully' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/users'] });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  // Create pack seed mutation
  const createPackSeedMutation = useMutation({
    mutationFn: ({ userId, setId, guaranteedCards }: { userId: string; setId: string; guaranteedCards: string[] }) =>
      apiRequest('POST', '/api/admin/pack-seeds', { userId, setId, guaranteedCards }),
    onSuccess: () => {
      toast({ title: 'Success', description: 'Pack seed created successfully' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/pack-seeds'] });
      setSelectedCardIds([]);
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  // Delete pack seed mutation
  const deletePackSeedMutation = useMutation({
    mutationFn: (seedId: string) => apiRequest('DELETE', `/api/admin/pack-seeds/${seedId}`),
    onSuccess: () => {
      toast({ title: 'Success', description: 'Pack seed removed successfully' });
      queryClient.invalidateQueries({ queryKey: ['/api/admin/pack-seeds'] });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleUpdateCoins = () => {
    if (!selectedUserId) {
      toast({ title: 'Error', description: 'Please select a user', variant: 'destructive' });
      return;
    }
    updateCoinsMutation.mutate({ userId: selectedUserId, coins: coinAmount });
  };

  const handleCreatePackSeed = () => {
    if (!selectedUserId || !selectedSetId) {
      toast({ title: 'Error', description: 'Please select a user and set', variant: 'destructive' });
      return;
    }
    createPackSeedMutation.mutate({ 
      userId: selectedUserId, 
      setId: selectedSetId, 
      guaranteedCards: selectedCardIds 
    });
  };

  const toggleCardSelection = (cardId: string) => {
    setSelectedCardIds(prev => 
      prev.includes(cardId) 
        ? prev.filter(id => id !== cardId)
        : [...prev, cardId]
    );
  };

  const getRarityColor = (rarity?: string | null) => {
    if (!rarity) return 'bg-gray-500';
    
    switch (rarity.toLowerCase()) {
      case 'common': return 'bg-gray-500';
      case 'uncommon': return 'bg-green-500';
      case 'rare': return 'bg-blue-500';
      case 'rare holo': return 'bg-purple-500';
      case 'ultra rare': return 'bg-yellow-500';
      case 'secret rare': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 glass-effect px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-red-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-lg">⚙️</span>
            </div>
            <h1 className="text-xl font-bold text-foreground">Admin Dashboard</h1>
          </div>
          
          <Button 
            variant="outline"
            onClick={() => window.location.hash = ''}
            data-testid="button-back-home"
          >
            <span className="mr-2">←</span>
            Back to App
          </Button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="pack-seeds">Pack Seeds</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* User Management */}
              <Card className="bg-card border-border p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Manage User Coins</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-2 block">
                      Select User
                    </label>
                    <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                      <SelectTrigger data-testid="select-user">
                        <SelectValue placeholder="Choose a user" />
                      </SelectTrigger>
                      <SelectContent>
                        {usersData?.data.map(user => (
                          <SelectItem key={user.id} value={user.id}>
                            {user.firstName} {user.lastName} ({user.email}) - {user.coins} coins
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted-foreground mb-2 block">
                      New Coin Amount
                    </label>
                    <Input
                      type="number"
                      value={coinAmount}
                      onChange={(e) => setCoinAmount(Number(e.target.value))}
                      placeholder="Enter coin amount"
                      data-testid="input-coins"
                    />
                  </div>

                  <Button 
                    onClick={handleUpdateCoins}
                    disabled={updateCoinsMutation.isPending}
                    className="w-full"
                    data-testid="button-update-coins"
                  >
                    {updateCoinsMutation.isPending ? 'Updating...' : 'Update Coins'}
                  </Button>
                </div>
              </Card>

              {/* Users List */}
              <Card className="bg-card border-border p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">All Users</h3>
                
                {usersLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="animate-pulse flex justify-between p-3 bg-muted rounded">
                        <div className="h-4 bg-muted-foreground rounded w-1/2"></div>
                        <div className="h-4 bg-muted-foreground rounded w-1/4"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {usersData?.data.map(user => (
                      <div key={user.id} className="flex items-center justify-between p-3 bg-secondary/30 rounded">
                        <div>
                          <p className="font-medium text-foreground">
                            {user.firstName} {user.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                        <div className="flex items-center space-x-2">
                          {user.isAdmin && (
                            <Badge variant="destructive">Admin</Badge>
                          )}
                          <Badge variant="secondary">{user.coins} 🪙</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </TabsContent>

          {/* Pack Seeds Tab */}
          <TabsContent value="pack-seeds" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Create Pack Seed */}
              <Card className="bg-card border-border p-6 lg:col-span-2">
                <h3 className="text-lg font-semibold text-foreground mb-4">Create Pack Seed</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Control what cards a user gets in their next pack opening.
                </p>
                
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-2 block">
                        User
                      </label>
                      <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                        <SelectTrigger data-testid="select-seed-user">
                          <SelectValue placeholder="Choose a user" />
                        </SelectTrigger>
                        <SelectContent>
                          {usersData?.data.map(user => (
                            <SelectItem key={user.id} value={user.id}>
                              {user.firstName} {user.lastName}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-2 block">
                        Pack Set
                      </label>
                      <Select value={selectedSetId} onValueChange={setSelectedSetId}>
                        <SelectTrigger data-testid="select-seed-set">
                          <SelectValue placeholder="Choose a set" />
                        </SelectTrigger>
                        <SelectContent>
                          {setsData?.data.map(set => (
                            <SelectItem key={set.id} value={set.id}>
                              {set.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {selectedSetId && cardsData?.data && (
                    <div>
                      <label className="text-sm font-medium text-muted-foreground mb-2 block">
                        Guaranteed Cards ({selectedCardIds.length} selected)
                      </label>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-64 overflow-y-auto border rounded p-4">
                        {cardsData.data.map(card => (
                          <div
                            key={card.id}
                            onClick={() => toggleCardSelection(card.id)}
                            className={`cursor-pointer p-2 rounded text-xs transition-colors ${
                              selectedCardIds.includes(card.id)
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary hover:bg-secondary/80'
                            }`}
                            data-testid={`card-${card.id}`}
                          >
                            <p className="font-medium truncate">{card.name}</p>
                            <div className="flex items-center justify-between mt-1">
                              <Badge 
                                className={`text-xs ${getRarityColor(card.rarity)} text-white`}
                              >
                                {card.rarity || 'Common'}
                              </Badge>
                              {card.hp && <span className="text-muted-foreground">{card.hp} HP</span>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button 
                    onClick={handleCreatePackSeed}
                    disabled={createPackSeedMutation.isPending || !selectedUserId || !selectedSetId}
                    className="w-full"
                    data-testid="button-create-seed"
                  >
                    {createPackSeedMutation.isPending ? 'Creating...' : 'Create Pack Seed'}
                  </Button>
                </div>
              </Card>

              {/* Active Pack Seeds */}
              <Card className="bg-card border-border p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Active Pack Seeds</h3>
                
                {seedsLoading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="animate-pulse p-3 bg-muted rounded">
                        <div className="h-4 bg-muted-foreground rounded mb-2"></div>
                        <div className="h-3 bg-muted-foreground rounded w-3/4"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {packSeedsData?.data.length === 0 ? (
                      <p className="text-muted-foreground text-sm text-center py-8">
                        No active pack seeds
                      </p>
                    ) : (
                      packSeedsData?.data.map(seed => {
                        const user = usersData?.data.find(u => u.id === seed.userId);
                        const set = setsData?.data.find(s => s.id === seed.setId);
                        
                        return (
                          <div key={seed.id} className="p-3 bg-secondary/30 rounded">
                            <div className="flex items-center justify-between mb-2">
                              <p className="font-medium text-foreground text-sm">
                                {user?.firstName} {user?.lastName}
                              </p>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => deletePackSeedMutation.mutate(seed.id)}
                                data-testid={`delete-seed-${seed.id}`}
                              >
                                Remove
                              </Button>
                            </div>
                            <p className="text-xs text-muted-foreground mb-1">
                              Set: {set?.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Cards: {seed.guaranteedCards?.length || 0} guaranteed
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </Card>
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-card border-border p-6 text-center">
                <div className="text-3xl font-bold text-foreground mb-2">
                  {usersData?.data.length || 0}
                </div>
                <div className="text-sm text-muted-foreground">Total Users</div>
              </Card>
              <Card className="bg-card border-border p-6 text-center">
                <div className="text-3xl font-bold text-foreground mb-2">
                  {setsData?.data.length || 0}
                </div>
                <div className="text-sm text-muted-foreground">Available Sets</div>
              </Card>
              <Card className="bg-card border-border p-6 text-center">
                <div className="text-3xl font-bold text-accent mb-2">
                  {packSeedsData?.data.length || 0}
                </div>
                <div className="text-sm text-muted-foreground">Active Seeds</div>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}