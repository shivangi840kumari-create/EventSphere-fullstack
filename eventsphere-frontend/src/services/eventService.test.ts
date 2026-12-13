import { describe, expect, it } from 'vitest';
import { normalizeEvent } from './eventService';

describe('normalizeEvent', () => {
  it('normalizes the EventSphere API event response into the frontend model', () => {
    expect(normalizeEvent({
      id: 'evt-1', eventCode: 'MUSIC-1', name: 'Live Music',
      venue: 'Main Hall', category: 'concert', date: '2099-05-12',
      time: '19:30', price: 250, totalSeats: 100, availableSeats: 82,
      featured: true,
    })).toMatchObject({
      id: 'evt-1', eventCode: 'MUSIC-1', name: 'Live Music',
      venue: 'Main Hall', category: 'Concert', date: '2099-05-12',
      time: '19:30', price: 250, totalSeats: 100, availableSeats: 82,
      featured: true,
    });
  });
});
