import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, jsonb, timestamp, boolean, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table with coins system
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  coins: integer("coins").default(100), // Starting coins for users
  isAdmin: boolean("is_admin").default(false), // Admin flag
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Pack seeding system for admin control
export const packSeeds = pgTable("pack_seeds", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  setId: varchar("set_id").notNull().references(() => sets.id),
  guaranteedCards: jsonb("guaranteed_cards").$type<string[]>(), // Admin can inject specific cards
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Pokemon TCG Set (Pack) schema
export const sets = pgTable("sets", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  series: text("series").notNull(),
  total: integer("total").notNull(),
  releaseDate: text("release_date").notNull(),
  images: jsonb("images").notNull().$type<{
    symbol: string;
    logo: string;
  }>(),
  featured: boolean("featured").default(false),
});

// Pokemon TCG Card schema
export const cards = pgTable("cards", {
  id: varchar("id").primaryKey(),
  name: text("name").notNull(),
  setId: varchar("set_id").notNull().references(() => sets.id),
  number: text("number").notNull(),
  rarity: text("rarity"),
  hp: integer("hp"),
  types: jsonb("types").$type<string[]>(),
  images: jsonb("images").notNull().$type<{
    small: string;
    large: string;
  }>(),
  tcgplayer: jsonb("tcgplayer").$type<{
    prices?: {
      normal?: { market?: number };
      holofoil?: { market?: number };
      reverseHolofoil?: { market?: number };
    };
  }>(),
});

// User collection schema
export const userCollections = pgTable("user_collections", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().default("default_user"), // Simplified for demo
  cardId: varchar("card_id").notNull().references(() => cards.id),
  quantity: integer("quantity").default(1),
  acquiredAt: timestamp("acquired_at").defaultNow(),
});

// Pack opening history
export const packOpenings = pgTable("pack_openings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().default("default_user"),
  setId: varchar("set_id").notNull().references(() => sets.id),
  cardsReceived: jsonb("cards_received").$type<string[]>(),
  openedAt: timestamp("opened_at").defaultNow(),
});

// Insert schemas
export const insertSetSchema = createInsertSchema(sets);
export const insertCardSchema = createInsertSchema(cards);
export const insertUserCollectionSchema = createInsertSchema(userCollections).omit({
  id: true,
  acquiredAt: true,
});
export const insertPackOpeningSchema = createInsertSchema(packOpenings).omit({
  id: true,
  openedAt: true,
});

// Types
export type InsertSet = z.infer<typeof insertSetSchema>;
export type Set = typeof sets.$inferSelect;

export type InsertCard = z.infer<typeof insertCardSchema>;
export type Card = typeof cards.$inferSelect;

export type InsertUserCollection = z.infer<typeof insertUserCollectionSchema>;
export type UserCollection = typeof userCollections.$inferSelect;

export type InsertPackOpening = z.infer<typeof insertPackOpeningSchema>;
export type PackOpening = typeof packOpenings.$inferSelect;

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

export const insertPackSeedSchema = createInsertSchema(packSeeds).omit({
  id: true,
  createdAt: true,
});
export type InsertPackSeed = z.infer<typeof insertPackSeedSchema>;
export type PackSeed = typeof packSeeds.$inferSelect;
