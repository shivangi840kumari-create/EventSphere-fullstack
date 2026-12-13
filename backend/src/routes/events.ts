import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import * as events from '../services/eventService';
import * as bookings from '../services/bookingService';
import { serializeBooking } from '../utils/serializers';

export const eventsRouter = Router();
eventsRouter.use(authenticate);

eventsRouter.get('/', async (_req, res) => {
  const list = await events.listUpcomingEvents();
  res.json({ success: true, count: list.length, data: list.map((e) => e.toJSON()) });
});

// NOTE: must be declared before '/:id'
eventsRouter.get('/search', async (req, res) => {
  const list = await events.searchEvents(req.query as Record<string, unknown>);
  res.json({ success: true, count: list.length, data: list.map((e) => e.toJSON()) });
});

eventsRouter.get('/:id', async (req, res) => {
  const ev = await events.getEvent(req.params.id);
  res.json({ success: true, data: ev.toJSON() });
});

eventsRouter.post('/', requireRole('ADMIN'), async (req, res) => {
  const ev = await events.createEvent(req.body ?? {});
  res.status(201).json({ success: true, message: 'Event created', data: ev.toJSON() });
});

eventsRouter.put('/:id', requireRole('ADMIN'), async (req, res) => {
  const ev = await events.updateEvent(req.params.id, req.body ?? {});
  res.json({ success: true, message: 'Event updated', data: ev!.toJSON() });
});

eventsRouter.delete('/:id', requireRole('ADMIN'), async (req, res) => {
  await events.deleteEvent(req.params.id);
  res.json({ success: true, message: 'Event deleted' });
});

eventsRouter.post('/:id/add-seats', requireRole('ADMIN'), async (req, res) => {
  const ev = await events.addSeats(req.params.id, req.body ?? {});
  res.json({ success: true, message: 'Seats added', data: ev.toJSON() });
});

eventsRouter.post('/:id/book', async (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  // `tickets` per the assessment; `ticketsCount` / `quantity` are what the EventSphere frontend sends.
  const raw = body.tickets ?? body.ticketsCount ?? body.quantity;
  const { booking, event } = await bookings.bookTickets(req.user!._id, req.params.id, raw);
  const dto = serializeBooking(booking, event);
  res.status(201).json({
    success: true,
    message: 'Booking confirmed',
    booking: dto,
    availableSeats: event.availableSeats,
  });
});
