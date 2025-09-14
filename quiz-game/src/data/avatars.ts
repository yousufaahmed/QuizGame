import { Avatar } from '../types/game';

export const AVATARS: Avatar[] = [
  // Male Avatars
  {
    id: 'male-1',
    name: 'Alex',
    image: '👨‍💼',
    gender: 'male'
  },
  {
    id: 'male-2',
    name: 'Bob',
    image: '👨‍🔬',
    gender: 'male'
  },
  {
    id: 'male-3',
    name: 'Charlie',
    image: '👨‍🎨',
    gender: 'male'
  },
  {
    id: 'male-4',
    name: 'David',
    image: '👨‍🚀',
    gender: 'male'
  },
  {
    id: 'male-5',
    name: 'Ethan',
    image: '👨‍⚕️',
    gender: 'male'
  },
  {
    id: 'male-6',
    name: 'Frank',
    image: '👨‍🏫',
    gender: 'male'
  },
  {
    id: 'male-7',
    name: 'George',
    image: '👨‍🍳',
    gender: 'male'
  },
  {
    id: 'male-8',
    name: 'Henry',
    image: '👨‍🎭',
    gender: 'male'
  },
  
  // Female Avatars
  {
    id: 'female-1',
    name: 'Alice',
    image: '👩‍💼',
    gender: 'female'
  },
  {
    id: 'female-2',
    name: 'Bella',
    image: '👩‍🔬',
    gender: 'female'
  },
  {
    id: 'female-3',
    name: 'Clara',
    image: '👩‍🎨',
    gender: 'female'
  },
  {
    id: 'female-4',
    name: 'Diana',
    image: '👩‍🚀',
    gender: 'female'
  },
  {
    id: 'female-5',
    name: 'Emma',
    image: '👩‍⚕️',
    gender: 'female'
  },
  {
    id: 'female-6',
    name: 'Fiona',
    image: '👩‍🏫',
    gender: 'female'
  },
  {
    id: 'female-7',
    name: 'Grace',
    image: '👩‍🍳',
    gender: 'female'
  },
  {
    id: 'female-8',
    name: 'Hannah',
    image: '👩‍🎭',
    gender: 'female'
  }
];

export const getAvatarsByGender = (gender: 'male' | 'female'): Avatar[] => {
  return AVATARS.filter(avatar => avatar.gender === gender);
};

export const getRandomAvatar = (): Avatar => {
  const randomIndex = Math.floor(Math.random() * AVATARS.length);
  return AVATARS[randomIndex];
};

export const getAvatarById = (id: string): Avatar | undefined => {
  return AVATARS.find(avatar => avatar.id === id);
}; 