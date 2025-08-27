const POKEMON_TCG_API_BASE = "https://api.pokemontcg.io/v2";
const API_KEY = import.meta.env.VITE_POKEMON_TCG_API_KEY;

interface PokemonTCGResponse<T> {
  data: T;
  page?: number;
  pageSize?: number;
  count?: number;
  totalCount?: number;
}

interface PokemonTCGSet {
  id: string;
  name: string;
  series: string;
  printedTotal: number;
  total: number;
  releaseDate: string;
  images: {
    symbol: string;
    logo: string;
  };
}

interface PokemonTCGCard {
  id: string;
  name: string;
  set: {
    id: string;
    name: string;
  };
  number: string;
  rarity?: string;
  hp?: number;
  types?: string[];
  images: {
    small: string;
    large: string;
  };
  tcgplayer?: {
    prices?: {
      normal?: { market?: number };
      holofoil?: { market?: number };
      reverseHolofoil?: { market?: number };
    };
  };
}

const apiRequest = async <T>(endpoint: string): Promise<T> => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  if (API_KEY) {
    headers['X-Api-Key'] = API_KEY;
  }

  const response = await fetch(`${POKEMON_TCG_API_BASE}${endpoint}`, {
    headers,
  });

  if (!response.ok) {
    throw new Error(`Pokemon TCG API error: ${response.status} ${response.statusText}`);
  }

  return response.json();
};

export const pokemonTCGApi = {
  // Get all sets
  getSets: async (): Promise<PokemonTCGSet[]> => {
    const response = await apiRequest<PokemonTCGResponse<PokemonTCGSet[]>>('/sets');
    return response.data;
  },

  // Get specific set
  getSet: async (setId: string): Promise<PokemonTCGSet> => {
    const response = await apiRequest<PokemonTCGResponse<PokemonTCGSet>>(`/sets/${setId}`);
    return response.data;
  },

  // Get cards from a set
  getCardsFromSet: async (setId: string): Promise<PokemonTCGCard[]> => {
    const response = await apiRequest<PokemonTCGResponse<PokemonTCGCard[]>>(`/cards?q=set.id:${setId}&pageSize=250`);
    return response.data;
  },

  // Search cards
  searchCards: async (query: string): Promise<PokemonTCGCard[]> => {
    const response = await apiRequest<PokemonTCGResponse<PokemonTCGCard[]>>(`/cards?q=${encodeURIComponent(query)}`);
    return response.data;
  },
};

// Transform Pokemon TCG API data to our schema format
export const transformSetData = (apiSet: PokemonTCGSet) => ({
  id: apiSet.id,
  name: apiSet.name,
  series: apiSet.series,
  total: apiSet.total,
  releaseDate: apiSet.releaseDate,
  images: apiSet.images,
  featured: false, // Default to false, can be set manually
});

export const transformCardData = (apiCard: PokemonTCGCard) => ({
  id: apiCard.id,
  name: apiCard.name,
  setId: apiCard.set.id,
  number: apiCard.number,
  rarity: apiCard.rarity || null,
  hp: apiCard.hp || null,
  types: apiCard.types || null,
  images: apiCard.images,
  tcgplayer: apiCard.tcgplayer || null,
});
