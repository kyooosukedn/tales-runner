import { ItemType } from '@/types';

/**
 * Item definitions
 */
export interface ItemDefinition {
  type: ItemType;
  name: string;
  description: string;
  icon: string;
  duration?: number; // For timed effects
  rarity: 'common' | 'rare' | 'legendary';
}

/**
 * All available items
 */
export const ITEMS: Record<ItemType, ItemDefinition> = {
  dashPotion: {
    type: 'dashPotion',
    name: 'Dash Potion',
    description: 'Temporary speed boost',
    icon: '⚡',
    duration: 3000,
    rarity: 'common',
  },
  airbag: {
    type: 'airbag',
    name: 'Airbag',
    description: 'Shield from one hit',
    icon: '🛡️',
    rarity: 'common',
  },
  bootsOfSpeed: {
    type: 'bootsOfSpeed',
    name: 'Boots of Speed',
    description: 'Max speed until you hit something',
    icon: '👢',
    rarity: 'rare',
  },
};

/**
 * Get item by type
 */
export function getItem(type: ItemType): ItemDefinition {
  return ITEMS[type];
}

/**
 * Get random item based on position (rubber banding)
 * Players in back get better items
 */
export function getRandomItem(position: number, totalPlayers: number = 1): ItemType {
  // If only one player, equal odds
  if (totalPlayers === 1) {
    const types: ItemType[] = ['dashPotion', 'airbag', 'dashPotion', 'bootsOfSpeed'];
    return types[Math.floor(Math.random() * types.length)];
  }

  // Rubber banding: last place gets best items
  const isInLast = position === totalPlayers;

  if (isInLast) {
    // Last place: high chance of boots
    return Math.random() < 0.4 ? 'bootsOfSpeed' :
           Math.random() < 0.5 ? 'dashPotion' : 'airbag';
  } else if (position >= totalPlayers * 0.7) {
    // Back of pack: balanced odds
    const types: ItemType[] = ['dashPotion', 'airbag', 'bootsOfSpeed'];
    return types[Math.floor(Math.random() * types.length)];
  } else {
    // Front runners: mostly dash potion, occasional airbag
    return Math.random() < 0.7 ? 'dashPotion' : 'airbag';
  }
}
