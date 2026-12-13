import { Schema, model, Types } from 'mongoose';

export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface IBooking {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  event: Types.ObjectId;
  tickets: number;
  pricePerTicket: number; // snapshot of the event price at booking time
  totalPrice: number; // snapshot: pricePerTicket * tickets
  bookedAt: Date;
  status: BookingStatus;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const bookingSchema = new Schema<IBooking>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    tickets: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: 'tickets must be a whole number' },
    },
    pricePerTicket: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: BOOKING_STATUSES, required: true, default: 'confirmed' },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, bookedAt: -1 });
bookingSchema.index({ event: 1, status: 1 });

export const Booking = model<IBooking>('Booking', bookingSchema);
