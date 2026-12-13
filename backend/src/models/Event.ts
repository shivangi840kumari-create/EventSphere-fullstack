import { Schema, model, Types } from 'mongoose';
import { splitDateTime } from '../utils/time';

export const CATEGORIES = ['Concert', 'Conference', 'Sports', 'Theatre'] as const;
export type Category = (typeof CATEGORIES)[number];

/** Case-insensitive collation used for event-code uniqueness (so "ev-1" and "EV-1" collide). */
export const CODE_COLLATION = { locale: 'en', strength: 2 } as const;

export interface IEvent {
  _id: Types.ObjectId;
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: Category;
  dateTime: Date; // UTC instant of the event start
  price: number;
  totalSeats: number;
  availableSeats: number;
  featured: boolean;
  imageUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const isInt = { validator: Number.isInteger, message: '{PATH} must be a whole number' };

const eventSchema = new Schema<IEvent>(
  {
    eventCode: { type: String, required: true, trim: true, maxlength: 40 },
    name: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '', trim: true, maxlength: 5000 },
    venue: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, enum: CATEGORIES, required: true },
    dateTime: { type: Date, required: true },
    price: { type: Number, required: true, min: 0 },
    totalSeats: { type: Number, required: true, min: 0, validate: isInt },
    availableSeats: { type: Number, required: true, min: 0, validate: isInt },
    featured: { type: Boolean, default: false },
    imageUrl: { type: String, trim: true, maxlength: 2000 },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, any>) => {
        const { date, time } = splitDateTime(ret.dateTime);
        return {
          id: String(ret._id),
          eventCode: ret.eventCode,
          name: ret.name,
          description: ret.description,
          venue: ret.venue,
          category: ret.category,
          date,
          time,
          dateTime: ret.dateTime instanceof Date ? ret.dateTime.toISOString() : ret.dateTime,
          price: ret.price,
          totalSeats: ret.totalSeats,
          availableSeats: ret.availableSeats,
          featured: ret.featured,
          imageUrl: ret.imageUrl,
          createdAt: ret.createdAt,
          updatedAt: ret.updatedAt,
        };
      },
    },
  }
);

// Unique event code enforced by the database itself (case-insensitive).
eventSchema.index({ eventCode: 1 }, { unique: true, collation: CODE_COLLATION });
eventSchema.index({ dateTime: 1 });
eventSchema.index({ category: 1, dateTime: 1 });
eventSchema.index({ price: 1 });

export const Event = model<IEvent>('Event', eventSchema);
