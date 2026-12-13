import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { getAdminStats, listAdminBookings, listAdminEvents } from '../services/adminService';
import { serializeBooking } from '../utils/serializers';

export const adminRouter = Router();
adminRouter.use(authenticate, requireRole('ADMIN'));

adminRouter.get('/events', async (_req, res) => {
  const rows = await listAdminEvents();
  res.json({ success: true, count: rows.length, data: rows.map((event) => event.toJSON()) });
});

adminRouter.get('/stats', async (_req, res) => {
  const data = await getAdminStats();
  res.json({ success: true, data });
});

adminRouter.get('/bookings', async (req, res) => {
  const rawLimit = req.query.limit;
  const limit = rawLimit === undefined ? 50 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    res.status(400).json({ success: false, message: 'limit must be an integer between 1 and 100' });
    return;
  }
  const rows = await listAdminBookings(limit);
  res.json({ success: true, count: rows.length, data: rows.map((b) => serializeBooking(b)) });
});
