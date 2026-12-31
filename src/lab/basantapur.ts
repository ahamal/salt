// Basantapur, on a page of its own (basantapur.html). Development only.
import { drawBasantapur } from '../render/basantapur';
import { show, type Crowd } from './place';

show({ 'The whole square': [33, 27, 74, 0, 50], 'As in the game': [33, 21, 19, 0, 58], 'The gate': [42.3, 20.3, 4.6, -74, 16, 0.95], 'Street of the temples': [32.4, 15.6, 17, -44, 24, 1.2], 'Nasal Chowk': [46.8, 27.6, 19, 2, 42, 0.6], 'Maru': [14.6, 34.6, 21, 40, 27, 1.4], 'Gaddi Baithak': [29, 40.4, 19, -48, 18, 1.4], 'Palace front': [45, 40.6, 25, 14, 20, 2], 'The square': [38, 49.5, 21, 0, 40], 'Kumari Ghar': [22.3, 45.2, 9, 198, 20, 1.1], 'Lohan Chowk': [55.6, 35, 27, 32, 36, 1.6], 'Taleju': [53.6, 9, 27, -20, 24, 2], 'Kal Bhairav': [32.6, 15, 4.6, -84, 10, 1.0], 'Shops and white wing': [24.4, 31.4, 17, -78, 22, 1.2], 'Kasthamandap': [3.5, 45.3, 17, 30, 26, 1.4] }, drawBasantapur, Object.values(import.meta.glob<Crowd>('../render/basantapur/people.ts', { eager: true }))[0]);
