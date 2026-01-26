import { CharacterDefinition } from '@/types';
import { COLORS } from '@/utils/constants';

export const CHARACTERS: CharacterDefinition[] = [
  {
    id: 'charlie',
    name: 'Charlie',
    stats: {
      speed: 3,
      acceleration: 3,
      power: 3,
      control: 3,
    },
    furyBonus: {
      type: 'duration',
      value: 5, // +5% duration
    },
    color: COLORS.charlie,
  },
  {
    id: 'mingming',
    name: 'Ming Ming',
    stats: {
      speed: 3,
      acceleration: 3,
      power: 2,
      control: 4,
    },
    furyBonus: {
      type: 'gain',
      value: 5, // +5% rage gain
    },
    color: COLORS.mingming,
  },
  {
    id: 'lina',
    name: 'Lina',
    stats: {
      speed: 1,
      acceleration: 6,
      power: 2,
      control: 5,
    },
    furyBonus: {
      type: 'evasion',
      value: 5, // +5% evasion
    },
    color: COLORS.lina,
  },
  {
    id: 'bigbo',
    name: 'Big Bo',
    stats: {
      speed: 5,
      acceleration: 2,
      power: 6,
      control: 1,
    },
    furyBonus: {
      type: 'transform',
      value: -5, // -5% transform time (recovers faster)
    },
    color: COLORS.bigbo,
  },
];

export function getCharacter(id: string): CharacterDefinition | undefined {
  return CHARACTERS.find(c => c.id === id);
}

export function getDefaultCharacter(): CharacterDefinition {
  return CHARACTERS[0]; // Charlie
}
