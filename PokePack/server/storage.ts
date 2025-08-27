import { type Set, type Card, type UserCollection, type PackOpening, type InsertSet, type InsertCard, type InsertUserCollection, type InsertPackOpening, type User, type UpsertUser, type PackSeed, type InsertPackSeed } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Sets
  getSets(): Promise<Set[]>;
  getFeaturedSets(): Promise<Set[]>;
  getSetById(id: string): Promise<Set | undefined>;
  createSet(set: InsertSet): Promise<Set>;

  // Cards
  getCardsBySetId(setId: string): Promise<Card[]>;
  getCardById(id: string): Promise<Card | undefined>;
  createCard(card: InsertCard): Promise<Card>;
  createCards(cards: InsertCard[]): Promise<Card[]>;

  // User Collection
  getUserCollection(userId?: string): Promise<UserCollection[]>;
  addToCollection(collection: InsertUserCollection): Promise<UserCollection>;
  getCollectionStats(userId?: string): Promise<{
    totalCards: number;
    uniqueCards: number;
    rareCards: number;
    totalValue: number;
  }>;

  // Pack Openings
  createPackOpening(opening: InsertPackOpening): Promise<PackOpening>;
  getPackOpeningHistory(userId?: string): Promise<PackOpening[]>;

  // User Management (Admin)
  createUser(user: UpsertUser): Promise<User>;
  getUsers(): Promise<User[]>;
  getUserById(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  updateUserCoins(userId: string, coins: number): Promise<User | undefined>;
  setUserAdmin(userId: string, isAdmin: boolean): Promise<User | undefined>;

  // Pack Seeding (Admin)
  createPackSeed(seed: InsertPackSeed): Promise<PackSeed>;
  getPackSeedForUser(userId: string, setId: string): Promise<PackSeed | undefined>;
  consumePackSeed(seedId: string): Promise<void>;
  getActivePackSeeds(): Promise<PackSeed[]>;
}

export class MemStorage implements IStorage {
  private sets: Map<string, Set>;
  private cards: Map<string, Card>;
  private userCollections: Map<string, UserCollection>;
  private packOpenings: Map<string, PackOpening>;
  private users: Map<string, User>;
  private packSeeds: Map<string, PackSeed>;

  constructor() {
    this.sets = new Map();
    this.cards = new Map();
    this.userCollections = new Map();
    this.packOpenings = new Map();
    this.users = new Map();
    this.packSeeds = new Map();

    // Create default admin user
    const adminUser: User = {
      id: "admin",
      email: "admin@pokevault.com",
      firstName: "Admin",
      lastName: "User",
      profileImageUrl: null,
      coins: 9999,
      isAdmin: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.users.set("admin", adminUser);

    // Create default demo user
    const demoUser: User = {
      id: "default_user",
      email: "demo@pokevault.com",
      firstName: "Demo",
      lastName: "Player",
      profileImageUrl: null,
      coins: 100,
      isAdmin: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.users.set("default_user", demoUser);
  }

  // Sets
  async getSets(): Promise<Set[]> {
    return Array.from(this.sets.values());
  }

  async getFeaturedSets(): Promise<Set[]> {
    return Array.from(this.sets.values()).filter(set => set.featured);
  }

  async getSetById(id: string): Promise<Set | undefined> {
    return this.sets.get(id);
  }

  async createSet(insertSet: InsertSet): Promise<Set> {
    const set: Set = { 
      ...insertSet,
      featured: insertSet.featured || false
    };
    this.sets.set(set.id, set);
    return set;
  }

  // Cards
  async getCardsBySetId(setId: string): Promise<Card[]> {
    return Array.from(this.cards.values()).filter(card => card.setId === setId);
  }

  async getCardById(id: string): Promise<Card | undefined> {
    return this.cards.get(id);
  }

  async createCard(insertCard: InsertCard): Promise<Card> {
    const card: Card = { 
      ...insertCard,
      rarity: insertCard.rarity || null,
      hp: insertCard.hp || null,
      types: insertCard.types ? Array.isArray(insertCard.types) ? insertCard.types : null : null,
      tcgplayer: insertCard.tcgplayer as Card['tcgplayer']
    };
    this.cards.set(card.id, card);
    return card;
  }

  async createCards(insertCards: InsertCard[]): Promise<Card[]> {
    const cards: Card[] = [];
    for (const insertCard of insertCards) {
      const card: Card = { 
        ...insertCard,
        rarity: insertCard.rarity || null,
        hp: insertCard.hp || null,
        types: insertCard.types ? Array.isArray(insertCard.types) ? insertCard.types : null : null,
        tcgplayer: insertCard.tcgplayer as Card['tcgplayer']
      };
      this.cards.set(card.id, card);
      cards.push(card);
    }
    return cards;
  }

  // User Collection
  async getUserCollection(userId = "default_user"): Promise<UserCollection[]> {
    return Array.from(this.userCollections.values()).filter(
      collection => collection.userId === userId
    );
  }

  async addToCollection(insertCollection: InsertUserCollection): Promise<UserCollection> {
    const id = randomUUID();
    const collection: UserCollection = {
      ...insertCollection,
      id,
      userId: insertCollection.userId || "default_user",
      quantity: insertCollection.quantity || 1,
      acquiredAt: new Date(),
    };
    this.userCollections.set(id, collection);
    return collection;
  }

  async getCollectionStats(userId = "default_user"): Promise<{
    totalCards: number;
    uniqueCards: number;
    rareCards: number;
    totalValue: number;
  }> {
    const userCollection = await this.getUserCollection(userId);
    const totalCards = userCollection.reduce((sum, item) => sum + (item.quantity || 1), 0);
    const uniqueCards = userCollection.length;
    
    let rareCards = 0;
    let totalValue = 0;

    for (const item of userCollection) {
      const card = this.cards.get(item.cardId);
      if (card) {
        if (card.rarity && ['Rare', 'Rare Holo', 'Ultra Rare', 'Secret Rare'].includes(card.rarity)) {
          rareCards += item.quantity || 1;
        }
        
        const price = card.tcgplayer?.prices?.normal?.market || 
                     card.tcgplayer?.prices?.holofoil?.market || 1;
        totalValue += price * (item.quantity || 1);
      }
    }

    return {
      totalCards,
      uniqueCards,
      rareCards,
      totalValue: Math.round(totalValue * 100) / 100,
    };
  }

  // Pack Openings
  async createPackOpening(insertOpening: InsertPackOpening): Promise<PackOpening> {
    const id = randomUUID();
    const opening: PackOpening = {
      ...insertOpening,
      id,
      userId: insertOpening.userId || "default_user",
      cardsReceived: insertOpening.cardsReceived ? Array.isArray(insertOpening.cardsReceived) ? insertOpening.cardsReceived : null : null,
      openedAt: new Date(),
    };
    this.packOpenings.set(id, opening);
    return opening;
  }

  async getPackOpeningHistory(userId = "default_user"): Promise<PackOpening[]> {
    return Array.from(this.packOpenings.values())
      .filter(opening => opening.userId === userId)
      .sort((a, b) => new Date(b.openedAt!).getTime() - new Date(a.openedAt!).getTime());
  }

  // User Management (Admin)
  async createUser(insertUser: UpsertUser): Promise<User> {
    const id = insertUser.id || randomUUID();
    const user: User = {
      ...insertUser,
      id,
      email: insertUser.email || null,
      firstName: insertUser.firstName || null,
      lastName: insertUser.lastName || null,
      profileImageUrl: insertUser.profileImageUrl || null,
      coins: insertUser.coins || 100,
      isAdmin: insertUser.isAdmin || false,
      createdAt: insertUser.createdAt || new Date(),
      updatedAt: insertUser.updatedAt || new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async getUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async getUserById(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async updateUserCoins(userId: string, coins: number): Promise<User | undefined> {
    const user = this.users.get(userId);
    if (user) {
      user.coins = coins;
      user.updatedAt = new Date();
      this.users.set(userId, user);
      return user;
    }
    return undefined;
  }

  async setUserAdmin(userId: string, isAdmin: boolean): Promise<User | undefined> {
    const user = this.users.get(userId);
    if (user) {
      user.isAdmin = isAdmin;
      user.updatedAt = new Date();
      this.users.set(userId, user);
      return user;
    }
    return undefined;
  }

  // Pack Seeding (Admin)
  async createPackSeed(insertSeed: InsertPackSeed): Promise<PackSeed> {
    const id = randomUUID();
    const seed: PackSeed = {
      ...insertSeed,
      id,
      guaranteedCards: insertSeed.guaranteedCards || null,
      isActive: insertSeed.isActive || true,
      createdAt: new Date(),
    };
    this.packSeeds.set(id, seed);
    return seed;
  }

  async getPackSeedForUser(userId: string, setId: string): Promise<PackSeed | undefined> {
    return Array.from(this.packSeeds.values()).find(
      seed => seed.userId === userId && seed.setId === setId && seed.isActive
    );
  }

  async consumePackSeed(seedId: string): Promise<void> {
    const seed = this.packSeeds.get(seedId);
    if (seed) {
      seed.isActive = false;
      this.packSeeds.set(seedId, seed);
    }
  }

  async getActivePackSeeds(): Promise<PackSeed[]> {
    return Array.from(this.packSeeds.values()).filter(seed => seed.isActive);
  }
}

export const storage = new MemStorage();
