import { Booking } from '../models/Booking';
import { Event } from '../models/Event';

export async function listAdminEvents() {
  return Event.find().sort({ dateTime: 1, _id: 1 });
}

export async function listAdminBookings(limit = 50) {
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 50, 1), 100);
  return Booking.find().sort({ bookedAt: -1, _id: -1 }).limit(safeLimit).populate('event');
}

export async function getAdminStats() {
  const [totalEvents, totalAvailableSeats, totalBookings, confirmedBookings, cancelledBookings, revenueRows] =
    await Promise.all([
      Event.countDocuments(),
      Event.aggregate([{ $group: { _id: null, seats: { $sum: '$availableSeats' } } }]),
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'confirmed' }),
      Booking.countDocuments({ status: 'cancelled' }),
      Booking.aggregate([
        { $match: { status: 'confirmed' } },
        { $group: { _id: null, revenue: { $sum: '$totalPrice' } } },
      ]),
    ]);

  return {
    totalEvents,
    totalAvailableSeats: totalAvailableSeats[0]?.seats ?? 0,
    totalBookings,
    confirmedBookings,
    cancelledBookings,
    revenue: Number((revenueRows[0]?.revenue ?? 0).toFixed(2)),
  };
}
