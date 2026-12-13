import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search } from 'lucide-react';
import { EventCategory, EventItem, EventSearchFilters } from '../types';
import { EventCard } from '../components/EventCard';
import { EventGridSkeleton } from '../components/LoadingSkeletons';
import { EmptyState } from '../components/EmptyState';

interface ExploreEventsPageProps {
  events: EventItem[];
  loadingEvents: boolean;
  searching: boolean;
  onSearch: (filters: EventSearchFilters) => Promise<EventItem[]>;
}

const CATEGORIES: EventCategory[] = ['Concert', 'Conference', 'Sports', 'Theatre'];

function parseCategoryParam(val: string | null): EventCategory | '' {
  if (!val) return '';
  const match = CATEGORIES.find((c) => c.toLowerCase() === val.toLowerCase());
  return match || '';
}

export const ExploreEventsPage: React.FC<ExploreEventsPageProps> = ({
  events,
  loadingEvents,
  searching,
  onSearch,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState<EventSearchFilters>(() => ({
    name: searchParams.get('name') || '',
    venue: searchParams.get('venue') || '',
    category: parseCategoryParam(searchParams.get('category')),
    startDate: searchParams.get('startDate') || '',
    endDate: searchParams.get('endDate') || '',
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : '',
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : '',
  }));

  const [results, setResults] = useState<EventItem[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const executeSearch = useCallback(
    async (activeFilters: EventSearchFilters) => {
      setSearchError(null);
      try {
        const data = await onSearch(activeFilters);
        setResults(data);
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'Unable to fetch search results.');
        setResults([]);
      }
    },
    [onSearch]
  );

  useEffect(() => {
    const initialCategory = parseCategoryParam(searchParams.get('category'));
    if (initialCategory) {
      const updated = { ...filters, category: initialCategory };
      setFilters(updated);
      executeSearch(updated);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextParams = new URLSearchParams();
    if (filters.name?.trim()) nextParams.set('name', filters.name.trim());
    if (filters.venue?.trim()) nextParams.set('venue', filters.venue.trim());
    if (filters.category) nextParams.set('category', filters.category);
    if (filters.startDate) nextParams.set('startDate', filters.startDate);
    if (filters.endDate) nextParams.set('endDate', filters.endDate);
    if (filters.minPrice !== '' && filters.minPrice !== undefined) {
      nextParams.set('minPrice', String(filters.minPrice));
    }
    if (filters.maxPrice !== '' && filters.maxPrice !== undefined) {
      nextParams.set('maxPrice', String(filters.maxPrice));
    }
    setSearchParams(nextParams);
    executeSearch(filters);
  };

  const handleClearFilters = () => {
    const cleared: EventSearchFilters = {
      name: '',
      venue: '',
      category: '',
      startDate: '',
      endDate: '',
      minPrice: '',
      maxPrice: '',
    };
    setFilters(cleared);
    setSearchParams(new URLSearchParams());
    setResults(null);
    setSearchError(null);
  };

  const displayedEvents = results !== null ? results : events;
  const isBusy = loadingEvents || searching;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Explore Events</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search by event name, venue, category, date range, and ticket price.
        </p>
      </div>

      {/* Filter Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-name" className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Event Name
            </label>
            <input
              id="filter-name"
              type="text"
              value={filters.name || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Symphony Night"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="filter-venue" className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={filters.venue || ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, venue: e.target.value }))}
              placeholder="e.g. Grand Arena"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="filter-category" className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category || ''}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, category: e.target.value as EventCategory | '' }))
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="filter-start-date" className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                From Date
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={filters.startDate || ''}
                onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
            <div>
              <label htmlFor="filter-end-date" className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                To Date
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={filters.endDate || ''}
                onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filter-min-price" className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Min Price ($)
            </label>
            <input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.minPrice === '' ? '' : filters.minPrice}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  minPrice: e.target.value === '' ? '' : Number(e.target.value),
                }))
              }
              placeholder="0"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="filter-max-price" className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Max Price ($)
            </label>
            <input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.maxPrice === '' ? '' : filters.maxPrice}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  maxPrice: e.target.value === '' ? '' : Number(e.target.value),
                }))
              }
              placeholder="Any"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div className="flex items-end gap-2 sm:col-span-2">
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              {searching ? 'Searching...' : 'Search Events'}
            </button>
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-4 w-4" />
              Clear Filters
            </button>
          </div>
        </div>
      </form>

      {searchError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {searchError}
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-600">
          {results !== null
            ? `Found ${displayedEvents.length} matching event${displayedEvents.length === 1 ? '' : 's'}`
            : `Showing ${displayedEvents.length} event${displayedEvents.length === 1 ? '' : 's'}`}
        </p>
      </div>

      {/* Results Grid */}
      {isBusy ? (
        <EventGridSkeleton count={6} />
      ) : displayedEvents.length === 0 ? (
        <EmptyState
          title="No events found"
          description="No events match your current search criteria. Try adjusting or clearing your filters."
          actionLabel="Clear Filters"
          onAction={handleClearFilters}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {displayedEvents.map((ev) => (
            <EventCard key={ev.id} event={ev} />
          ))}
        </div>
      )}
    </div>
  );
};
