import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserCollectionSchema, insertPackOpeningSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all sets
  app.get("/api/sets", async (_req, res) => {
    try {
      const sets = await storage.getSets();
      res.json({ data: sets });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch sets" });
    }
  });

  // Get featured sets
  app.get("/api/sets/featured", async (_req, res) => {
    try {
      const sets = await storage.getFeaturedSets();
      res.json({ data: sets });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch featured sets" });
    }
  });

  // Get set by ID
  app.get("/api/sets/:id", async (req, res) => {
    try {
      const set = await storage.getSetById(req.params.id);
      if (!set) {
        return res.status(404).json({ error: "Set not found" });
      }
      res.json({ data: set });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch set" });
    }
  });

  // Get cards by set ID
  app.get("/api/sets/:id/cards", async (req, res) => {
    try {
      const cards = await storage.getCardsBySetId(req.params.id);
      res.json({ data: cards });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch cards" });
    }
  });

  // Open a pack (simulate pack opening with admin seed support)
  app.post("/api/packs/:setId/open", async (req, res) => {
    try {
      const setId = req.params.setId;
      const userId = req.body.userId || "default_user"; // Allow userId to be passed
      
      const set = await storage.getSetById(setId);
      if (!set) {
        return res.status(404).json({ error: "Set not found" });
      }

      const allCards = await storage.getCardsBySetId(setId);
      if (allCards.length === 0) {
        return res.status(400).json({ error: "No cards available in this set" });
      }

      let selectedCards = [];

      // Check if admin has seeded this pack for the user
      const packSeed = await storage.getPackSeedForUser(userId, setId);
      
      if (packSeed && packSeed.guaranteedCards && packSeed.guaranteedCards.length > 0) {
        console.log(`🎯 Admin seeded pack detected for user ${userId} in set ${setId}`);
        
        // Add guaranteed cards first
        for (const cardId of packSeed.guaranteedCards) {
          const card = await storage.getCardById(cardId);
          if (card) {
            selectedCards.push(card);
          }
        }

        // Fill remaining slots with random cards (avoid duplicates)
        const usedCardIds = new Set(selectedCards.map(c => c.id));
        const remainingSlots = 5 - selectedCards.length;
        
        for (let i = 0; i < remainingSlots && usedCardIds.size < allCards.length; i++) {
          const availableCards = allCards.filter(card => !usedCardIds.has(card.id));
          if (availableCards.length > 0) {
            const randomCard = availableCards[Math.floor(Math.random() * availableCards.length)];
            selectedCards.push(randomCard);
            usedCardIds.add(randomCard.id);
          }
        }

        // Consume the pack seed after use
        await storage.consumePackSeed(packSeed.id);
        console.log(`✅ Pack seed consumed: ${packSeed.id}`);
      } else {
        // Normal pack opening - select 5 random cards with rarity weighting
        const usedIndices = new Set();

        // Ensure at least one rare card
        const rareCards = allCards.filter(card => 
          card.rarity && ['Rare', 'Rare Holo', 'Ultra Rare', 'Secret Rare'].includes(card.rarity)
        );
        if (rareCards.length > 0) {
          const rareCard = rareCards[Math.floor(Math.random() * rareCards.length)];
          selectedCards.push(rareCard);
          usedIndices.add(allCards.findIndex(c => c.id === rareCard.id));
        }

        // Fill remaining slots
        while (selectedCards.length < 5 && usedIndices.size < allCards.length) {
          const randomIndex = Math.floor(Math.random() * allCards.length);
          if (!usedIndices.has(randomIndex)) {
            selectedCards.push(allCards[randomIndex]);
            usedIndices.add(randomIndex);
          }
        }
      }

      // Add cards to user collection
      for (const card of selectedCards) {
        await storage.addToCollection({
          cardId: card.id,
          userId: "default_user",
          quantity: 1,
        });
      }

      // Record pack opening
      await storage.createPackOpening({
        setId,
        userId: "default_user",
        cardsReceived: selectedCards.map(c => c.id),
      });

      res.json({ data: selectedCards });
    } catch (error) {
      console.error("Pack opening error:", error);
      res.status(500).json({ error: "Failed to open pack" });
    }
  });

  // Get user collection
  app.get("/api/collection", async (_req, res) => {
    try {
      const collection = await storage.getUserCollection();
      
      // Enrich collection with card data
      const enrichedCollection = [];
      for (const item of collection) {
        const card = await storage.getCardById(item.cardId);
        if (card) {
          enrichedCollection.push({
            ...item,
            card,
          });
        }
      }

      res.json({ data: enrichedCollection });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch collection" });
    }
  });

  // Get collection stats
  app.get("/api/collection/stats", async (_req, res) => {
    try {
      const stats = await storage.getCollectionStats();
      res.json({ data: stats });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch collection stats" });
    }
  });

  // Get pack opening history
  app.get("/api/history", async (_req, res) => {
    try {
      const history = await storage.getPackOpeningHistory();
      res.json({ data: history });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch history" });
    }
  });

  // Initialize data with sample Pokemon TCG sets and cards
  app.post("/api/init", async (_req, res) => {
    try {
      // Create sample featured sets
      const sampleSets = [
        {
          id: "base1",
          name: "Base Set",
          series: "Base",
          total: 102,
          releaseDate: "1999-01-09",
          images: {
            symbol: "https://images.pokemontcg.io/base1/symbol.png",
            logo: "https://images.pokemontcg.io/base1/logo.png"
          },
          featured: true
        },
        {
          id: "neo1",
          name: "Neo Genesis",
          series: "Neo",
          total: 111,
          releaseDate: "2000-12-16",
          images: {
            symbol: "https://images.pokemontcg.io/neo1/symbol.png",
            logo: "https://images.pokemontcg.io/neo1/logo.png"
          },
          featured: true
        },
        {
          id: "gym1",
          name: "Gym Heroes",
          series: "Gym",
          total: 132,
          releaseDate: "2000-08-14",
          images: {
            symbol: "https://images.pokemontcg.io/gym1/symbol.png",
            logo: "https://images.pokemontcg.io/gym1/logo.png"
          },
          featured: true
        },
        {
          id: "base2",
          name: "Jungle",
          series: "Base",
          total: 64,
          releaseDate: "1999-06-16",
          images: {
            symbol: "https://images.pokemontcg.io/base2/symbol.png",
            logo: "https://images.pokemontcg.io/base2/logo.png"
          },
          featured: false
        },
        {
          id: "base3",
          name: "Fossil",
          series: "Base",
          total: 62,
          releaseDate: "1999-10-10",
          images: {
            symbol: "https://images.pokemontcg.io/base3/symbol.png",
            logo: "https://images.pokemontcg.io/base3/logo.png"
          },
          featured: false
        }
      ];

      // Create sets in storage
      for (const setData of sampleSets) {
        await storage.createSet(setData);
      }

      // Create sample cards for each set
      const sampleCards = [
        // Base Set Cards
        {
          id: "base1-1",
          name: "Alakazam",
          setId: "base1",
          number: "1",
          rarity: "Rare Holo",
          hp: 80,
          types: ["Psychic"],
          images: {
            small: "https://images.pokemontcg.io/base1/1.png",
            large: "https://images.pokemontcg.io/base1/1_hires.png"
          },
          tcgplayer: {
            prices: {
              holofoil: { market: 45.99 }
            }
          }
        },
        {
          id: "base1-4",
          name: "Charizard",
          setId: "base1",
          number: "4",
          rarity: "Rare Holo",
          hp: 120,
          types: ["Fire"],
          images: {
            small: "https://images.pokemontcg.io/base1/4.png",
            large: "https://images.pokemontcg.io/base1/4_hires.png"
          },
          tcgplayer: {
            prices: {
              holofoil: { market: 350.99 }
            }
          }
        },
        {
          id: "base1-7",
          name: "Hitmonchan",
          setId: "base1",
          number: "7",
          rarity: "Rare Holo",
          hp: 70,
          types: ["Fighting"],
          images: {
            small: "https://images.pokemontcg.io/base1/7.png",
            large: "https://images.pokemontcg.io/base1/7_hires.png"
          },
          tcgplayer: {
            prices: {
              holofoil: { market: 25.99 }
            }
          }
        },
        {
          id: "base1-25",
          name: "Pikachu",
          setId: "base1",
          number: "25",
          rarity: "Common",
          hp: 40,
          types: ["Lightning"],
          images: {
            small: "https://images.pokemontcg.io/base1/58.png",
            large: "https://images.pokemontcg.io/base1/58_hires.png"
          },
          tcgplayer: {
            prices: {
              normal: { market: 8.99 }
            }
          }
        },
        {
          id: "base1-70",
          name: "Energy Removal",
          setId: "base1",
          number: "70",
          rarity: "Common",
          hp: null,
          types: null,
          images: {
            small: "https://images.pokemontcg.io/base1/92.png",
            large: "https://images.pokemontcg.io/base1/92_hires.png"
          },
          tcgplayer: {
            prices: {
              normal: { market: 2.99 }
            }
          }
        }
      ];

      // Add more cards for other sets
      const additionalCards = [
        // Neo Genesis
        {
          id: "neo1-1",
          name: "Ampharos",
          setId: "neo1",
          number: "1",
          rarity: "Rare Holo",
          hp: 90,
          types: ["Lightning"],
          images: {
            small: "https://images.pokemontcg.io/neo1/1.png",
            large: "https://images.pokemontcg.io/neo1/1_hires.png"
          },
          tcgplayer: {
            prices: {
              holofoil: { market: 89.99 }
            }
          }
        },
        {
          id: "neo1-4",
          name: "Lugia",
          setId: "neo1",
          number: "4",
          rarity: "Rare Holo",
          hp: 90,
          types: ["Colorless"],
          images: {
            small: "https://images.pokemontcg.io/neo1/9.png",
            large: "https://images.pokemontcg.io/neo1/9_hires.png"
          },
          tcgplayer: {
            prices: {
              holofoil: { market: 125.99 }
            }
          }
        },
        // Gym Heroes
        {
          id: "gym1-1",
          name: "Brock's Rhydon",
          setId: "gym1",
          number: "1",
          rarity: "Rare Holo",
          hp: 80,
          types: ["Fighting"],
          images: {
            small: "https://images.pokemontcg.io/gym1/1.png",
            large: "https://images.pokemontcg.io/gym1/1_hires.png"
          },
          tcgplayer: {
            prices: {
              holofoil: { market: 34.99 }
            }
          }
        }
      ];

      const allCards = [...sampleCards, ...additionalCards];

      // Create all cards in storage
      await storage.createCards(allCards);

      res.json({ 
        message: "Sample data initialized successfully",
        sets: sampleSets.length,
        cards: allCards.length
      });
    } catch (error) {
      console.error("Failed to initialize sample data:", error);
      res.status(500).json({ error: "Failed to initialize data" });
    }
  });

  // Admin middleware (simple check for demo)
  const isAdmin = (req: any, res: any, next: any) => {
    const adminKey = req.headers['x-admin-key'];
    if (adminKey === 'admin123') {
      return next();
    }
    return res.status(403).json({ error: 'Admin access required' });
  };

  // Admin Routes
  
  // Get all users
  app.get("/api/admin/users", isAdmin, async (_req, res) => {
    try {
      const users = await storage.getUsers();
      res.json({ data: users });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // Update user coins
  app.put("/api/admin/users/:id/coins", isAdmin, async (req, res) => {
    try {
      const { coins } = req.body;
      const user = await storage.updateUserCoins(req.params.id, coins);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json({ data: user });
    } catch (error) {
      res.status(500).json({ error: "Failed to update user coins" });
    }
  });

  // Set user admin status
  app.put("/api/admin/users/:id/admin", isAdmin, async (req, res) => {
    try {
      const { isAdmin: userIsAdmin } = req.body;
      const user = await storage.setUserAdmin(req.params.id, userIsAdmin);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json({ data: user });
    } catch (error) {
      res.status(500).json({ error: "Failed to update user admin status" });
    }
  });

  // Create pack seed for user
  app.post("/api/admin/pack-seeds", isAdmin, async (req, res) => {
    try {
      const { userId, setId, guaranteedCards } = req.body;
      
      // Validate that user and set exist
      const user = await storage.getUserById(userId);
      const set = await storage.getSetById(setId);
      
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      if (!set) {
        return res.status(404).json({ error: "Set not found" });
      }

      // Validate that guaranteed cards exist and belong to the set
      if (guaranteedCards && guaranteedCards.length > 0) {
        for (const cardId of guaranteedCards) {
          const card = await storage.getCardById(cardId);
          if (!card || card.setId !== setId) {
            return res.status(400).json({ error: `Card ${cardId} not found in set ${setId}` });
          }
        }
      }

      const seed = await storage.createPackSeed({
        userId,
        setId,
        guaranteedCards: guaranteedCards || null,
        isActive: true,
      });

      res.json({ data: seed });
    } catch (error) {
      console.error("Failed to create pack seed:", error);
      res.status(500).json({ error: "Failed to create pack seed" });
    }
  });

  // Get active pack seeds
  app.get("/api/admin/pack-seeds", isAdmin, async (_req, res) => {
    try {
      const seeds = await storage.getActivePackSeeds();
      res.json({ data: seeds });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch pack seeds" });
    }
  });

  // Delete pack seed
  app.delete("/api/admin/pack-seeds/:id", isAdmin, async (req, res) => {
    try {
      await storage.consumePackSeed(req.params.id);
      res.json({ message: "Pack seed consumed successfully" });
    } catch (error) {
      res.status(500).json({ error: "Failed to consume pack seed" });
    }
  });

  // Get user details for admin
  app.get("/api/admin/users/:id", isAdmin, async (req, res) => {
    try {
      const user = await storage.getUserById(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Get user's collection and pack history
      const collection = await storage.getUserCollection(user.id);
      const history = await storage.getPackOpeningHistory(user.id);
      const stats = await storage.getCollectionStats(user.id);

      res.json({ 
        data: {
          user,
          collection: collection.length,
          packHistory: history.length,
          stats
        }
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user details" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
