import { parseEventInput, assertPositiveInt, asObjectId, parseCategory } from '../src/utils/validation';
import { dayBoundary, escapeRegex, parseLocalDateTime, parseIsoInstant, roundMoney, splitDateTime } from '../src/utils/time';
import { AppError } from '../src/utils/errors';

describe('assertPositiveInt', () => {
  it.each([[1], [2], [999]])('accepts %p', (n) => expect(assertPositiveInt(n, 'x')).toBe(n));
  it.each([[0], [-1], [1.1], ['1'], [null], [undefined], [Infinity], [NaN], [2 ** 60], [{}]])('rejects %p with a 400', (v) => {
    expect(() => assertPositiveInt(v, 'x')).toThrow(AppError);
    try {
      assertPositiveInt(v, 'x');
    } catch (e) {
      expect((e as AppError).status).toBe(400);
    }
  });
});

describe('time helpers (Asia/Kolkata, UTC+05:30, no DST)', () => {
  it('converts local date+time to a UTC instant and back', () => {
    const d = parseLocalDateTime('2030-06-15', '09:30')!;
    expect(d.toISOString()).toBe('2030-06-15T04:00:00.000Z');
    expect(splitDateTime(d)).toEqual({ date: '2030-06-15', time: '09:30' });
  });
  it('handles the day rollover between UTC and local time', () => {
    const d = parseLocalDateTime('2030-06-15', '01:00')!;
    expect(d.toISOString()).toBe('2030-06-14T19:30:00.000Z');
    expect(splitDateTime(d).date).toBe('2030-06-15');
  });
  it('rejects impossible dates and times', () => {
    expect(parseLocalDateTime('2030-02-30', '10:00')).toBeNull();
    expect(parseLocalDateTime('2030-01-01', '24:00')).toBeNull();
    expect(parseLocalDateTime('01/01/2030', '10:00')).toBeNull();
  });
  it('ISO instants need an explicit offset', () => {
    expect(parseIsoInstant('2030-01-01T10:00:00+05:30')!.toISOString()).toBe('2030-01-01T04:30:00.000Z');
    expect(parseIsoInstant('2030-01-01T10:00:00')).toBeNull();
  });
  it('day boundaries span the local day', () => {
    expect(dayBoundary('2030-06-15', 'start')!.toISOString()).toBe('2030-06-14T18:30:00.000Z');
    expect(dayBoundary('2030-06-15', 'end')!.toISOString()).toBe('2030-06-15T18:29:59.999Z');
  });
  it('roundMoney / escapeRegex', () => {
    expect(roundMoney(0.1 * 3)).toBe(0.3);
    expect(escapeRegex('a.b*c')).toBe('a\\.b\\*c');
  });
});

describe('parseEventInput', () => {
  const full = { eventCode: 'X', name: 'n', venue: 'v', category: 'sports', date: '2030-01-01', time: '10:00', price: 0, availableSeats: 5 };
  it('accepts a full valid payload (price 0 allowed, category normalised)', () => {
    const out = parseEventInput(full, false);
    expect(out).toMatchObject({ eventCode: 'X', category: 'Sports', price: 0, availableSeats: 5 });
    expect(out.dateTime).toBeInstanceOf(Date);
  });
  it('requires all fields on create but not on update', () => {
    expect(() => parseEventInput({}, false)).toThrow(AppError);
    expect(parseEventInput({}, true)).toEqual({});
  });
  it('rejects totalSeats lower than availableSeats', () => {
    expect(() => parseEventInput({ ...full, totalSeats: 1 }, false)).toThrow(/totalSeats/);
  });
  it('accepts frontend aliases for seats', () => {
    expect(parseEventInput({ ...full, availableSeats: undefined, seatsAvailable: 7 }, false).availableSeats).toBe(7);
  });
});

describe('misc validators', () => {
  it('asObjectId accepts 24-hex ids only', () => {
    expect(String(asObjectId('64b7f0f0f0f0f0f0f0f0f0f0', 'event'))).toBe('64b7f0f0f0f0f0f0f0f0f0f0');
    expect(() => asObjectId('short', 'event')).toThrow(AppError);
    expect(() => asObjectId('aaaaaaaaaaaa', 'event')).toThrow(AppError); // 12-char string is NOT accepted as an id
  });
  it('parseCategory', () => {
    expect(parseCategory(' THEATRE ')).toBe('Theatre');
    expect(() => parseCategory('opera')).toThrow(AppError);
    expect(() => parseCategory(5)).toThrow(AppError);
  });
});
