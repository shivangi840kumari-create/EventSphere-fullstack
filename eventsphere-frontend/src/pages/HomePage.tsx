import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Music, Presentation, Search, Sparkles, Theater, Trophy } from 'lucide-react';
import { EventCategory, EventItem } from '../types';
import { isUpcomingEvent } from '../utils/businessRules';
import { EventCard } from '../components/EventCard';
import { EventGridSkeleton } from '../components/LoadingSkeletons';
import { EmptyState } from '../components/EmptyState';

interface HomePageProps {
  events: EventItem[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

const CATEGORIES: { name: EventCategory; description: string; icon: React.ReactNode }[] = [
  {
    name: 'Concert',
    description: 'Live music tours, festivals & performances',
    icon: <Music className="h-5 w-5 text-purple-600" />,
  },
  {
    name: 'Conference',
    description: 'Industry summits, keynotes & workshops',
    icon: <Presentation className="h-5 w-5 text-sky-600" />,
  },
  {
    name: 'Sports',
    description: 'Championships, matches & live arenas',
    icon: <Trophy className="h-5 w-5 text-emerald-600" />,
  },
  {
    name: 'Theatre',
    description: 'Stage plays, musicals & dramatic arts',
    icon: <Theater className="h-5 w-5 text-amber-600" />,
  },
];

export const HomePage: React.FC<HomePageProps> = ({ events, loading, error, onRetry }) => {
  const navigate = useNavigate();

  // Assessment rule: Only upcoming events should be displayed on the homepage
  const upcomingEvents = useMemo(() => {
    const now = new Date();
    return events.filter((ev) => isUpcomingEvent(ev, now));
  }, [events]);

  const featuredEvents = useMemo(
    () => upcomingEvents.filter((ev) => ev.featured).slice(0, 3),
    [upcomingEvents]
  );

  const handleCategoryClick = (category: EventCategory) => {
    navigate(`/events?category=${encodeURIComponent(category)}`);
  };

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="rounded-3xl bg-gradient-to-br from-slate-900 via-brand-700 to-indigo-900 px-6 py-12 text-white shadow-lg sm:px-10 sm:py-16">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-100">
            <Sparkles className="h-3.5 w-3.5" />
            Official Event Ticket Booking
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Discover Live Events & Reserve Seats Instantly
          </h1>
          <p className="mt-4 text-base text-indigo-100 sm:text-lg">
            Browse upcoming concerts, conferences, sporting fixtures, and theatrical productions with real-time seat availability.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/events"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow transition hover:bg-indigo-50"
            >
              <Search className="h-4 w-4 text-brand-600" />
              Search Events
            </Link>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              View All Upcoming Events
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Event Categories */}
      <section aria-labelledby="categories-heading">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 id="categories-heading" className="text-2xl font-bold text-slate-900">
              Event Categories
            </h2>
            <p className="text-sm text-slate-600">Filter upcoming tickets by category</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => handleCategoryClick(cat.name)}
              className="group flex flex-col items-start rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-brand-300 hover:shadow-md"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-50 transition group-hover:scale-105">
                {cat.icon}
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-brand-600">
                {cat.name}
              </h3>
              <p className="mt-1 text-xs text-slate-500">{cat.description}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Events */}
      {featuredEvents.length > 0 && (
        <section aria-labelledby="featured-heading">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 id="featured-heading" className="text-2xl font-bold text-slate-900">
                Featured Events
              </h2>
              <p className="text-sm text-slate-600">Spotlight picks from upcoming events</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featuredEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Events */}
      <section aria-labelledby="upcoming-heading">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="upcoming-heading" className="text-2xl font-bold text-slate-900">
              Upcoming Events
            </h2>
            <p className="text-sm text-slate-600">
              Showing {upcomingEvents.length} upcoming event{upcomingEvents.length === 1 ? '' : 's'}
            </p>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            Search & Filter All
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <EventGridSkeleton count={6} />
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
            <p className="text-sm font-medium text-rose-800">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Retry
            </button>
          </div>
        ) : upcomingEvents.length === 0 ? (
          <EmptyState
            title="No upcoming events available"
            description="Check back soon for newly scheduled concerts, conferences, sports, and theatre events."
            actionLabel="Explore Search"
            onAction={() => navigate('/events')}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {upcomingEvents.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
