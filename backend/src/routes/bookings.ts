import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import * as bookings from '../services/bookingService';
import { serializeBooking } from '../utils/serializers';

export const bookingsRouter = Router();
bookingsRouter.use(authenticate);

bookingsRouter.get('/me', async (req, res) => {
  const list = await bookings.listUserBookings(req.user!._id);
  res.json({ success: true, count: list.length, data: list.map((b) => serializeBooking(b)) });
});

bookingsRouter.post('/:id/cancel', async (req, res) => {
  const { booking, event } = await bookings.cancelBooking(req.user!._id, req.params.id);
  res.json({
    success: true,
    message: 'Booking cancelled; tickets returned to the event',
    booking: serializeBooking(booking, event),
    availableSeats: event.availableSeats,
  });
});
