import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal, Map as MapIcon, LayoutGrid, LocateFixed } from 'lucide-react';
import { api } from '../../services/api';
import { CONDITION_LABELS } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { ListingCard } from '../../components/ui/ListingCard';
import { LoadingState, EmptyState, ErrorState } from '../../components/ui/States';
import { MapPreview } from '../../components/ui/MapPreview';
import { Pagination } from '../../components/ui/Pagination';

export function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const condition = searchParams.get('condition') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const verifiedOnly = searchParams.get('verifiedOnly') === 'true';
  const sort = searchParams.get('sort') || 'recent';
  const lat = searchParams.get('lat') || '';
  const lng = searchParams.get('lng') || '';
  const radiusKm = searchParams.get('radiusKm') || '';

  const [searchInput, setSearchInput] = useState(q);

  const updateParam = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === '' || v === null || v === false) next.delete(k);
      else next.set(k, String(v));
    });
    if (!('page' in updates)) next.set('page', '1');
    setSearchParams(next);
  };

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get('/categories');
      return data?.data?.categories || [];
    },
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['discover', searchParams.toString()],
    queryFn: async () => {
      const { data: res } = await api.get(`/listings?${searchParams.toString()}`);
      return res?.data;
    },
  });

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateParam({
          lat: pos.coords.latitude.toFixed(4),
          lng: pos.coords.longitude.toFixed(4),
          radiusKm: radiusKm || '10',
          sort: 'nearest',
        });
      },
      () => {
        // Fallback to Bhopal central coordinates if user denies browser location
        updateParam({ lat: '23.2599', lng: '77.4126', radiusKm: '12', sort: 'nearest' });
      }
    );
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam({ q: searchInput.trim() });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1F2421]">
            Discover items in Bhopal
          </h1>
          <p className="text-sm text-[#525B56] mt-1">
            Approximate pickup areas are shown publicly to protect neighbor privacy.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === 'grid' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid className="h-4 w-4" />
            Grid
          </Button>
          <Button
            variant={viewMode === 'map' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setViewMode('map')}
          >
            <MapIcon className="h-4 w-4" />
            Map
          </Button>
        </div>
      </div>

      {/* Search & Controls */}
      <div className="rounded-xl border border-[#E4DFD7] bg-white p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78807B]" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search item, brand, model, or neighborhood (e.g. Arera, Sony, drill)"
                className="w-full rounded-lg border border-[#D8D1C5] bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2F6F5E]/25 focus:border-[#2F6F5E]"
              />
            </div>
            <Button type="submit" size="md">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sort}
              onChange={(e) => updateParam({ sort: e.target.value })}
              className="rounded-lg border border-[#D8D1C5] bg-white px-3 py-2 text-sm"
            >
              <option value="recent">Recently added</option>
              <option value="popular">Most popular</option>
              <option value="price_asc">Lowest daily price</option>
              <option value="price_desc">Highest daily price</option>
              {lat && lng && <option value="nearest">Nearest first</option>}
            </select>

            <Button
              variant="secondary"
              size="md"
              onClick={handleUseMyLocation}
              title="Sort by distance in Bhopal"
            >
              <LocateFixed className="h-4 w-4 text-[#2F6F5E]" />
              Near me
            </Button>

            <Button
              variant="secondary"
              size="md"
              onClick={() => setShowFilters((v) => !v)}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filters
            </Button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => updateParam({ category: '' })}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap border transition-colors ${
              !category
                ? 'bg-[#2F6F5E] text-white border-[#2F6F5E]'
                : 'bg-[#FAF8F5] text-[#525B56] border-[#E4DFD7] hover:bg-[#F3EFE8]'
            }`}
          >
            All Categories
          </button>
          {(categories || []).map((c) => (
            <button
              key={c._id}
              type="button"
              onClick={() => updateParam({ category: c.slug })}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap border transition-colors ${
                category === c.slug
                  ? 'bg-[#2F6F5E] text-white border-[#2F6F5E]'
                  : 'bg-[#FAF8F5] text-[#525B56] border-[#E4DFD7] hover:bg-[#F3EFE8]'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Expanded Filters */}
        {showFilters && (
          <div className="pt-4 border-t border-[#E4DFD7] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-sm">
            <div>
              <label className="block text-xs font-medium text-[#525B56] mb-1">
                Condition
              </label>
              <select
                value={condition}
                onChange={(e) => updateParam({ condition: e.target.value })}
                className="w-full rounded-lg border border-[#D8D1C5] px-3 py-2 text-sm"
              >
                <option value="">Any condition</option>
                {Object.entries(CONDITION_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#525B56] mb-1">
                Min daily ₹
              </label>
              <input
                type="number"
                value={minPrice}
                onChange={(e) => updateParam({ minPrice: e.target.value })}
                placeholder="0"
                className="w-full rounded-lg border border-[#D8D1C5] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#525B56] mb-1">
                Max daily ₹
              </label>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => updateParam({ maxPrice: e.target.value })}
                placeholder="5000"
                className="w-full rounded-lg border border-[#D8D1C5] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#525B56] mb-1">
                Radius (km)
              </label>
              <select
                value={radiusKm}
                onChange={(e) =>
                  updateParam({
                    radiusKm: e.target.value,
                    ...(e.target.value && !lat ? { lat: '23.2599', lng: '77.4126' } : {}),
                  })
                }
                className="w-full rounded-lg border border-[#D8D1C5] px-3 py-2 text-sm"
              >
                <option value="">Anywhere in Bhopal</option>
                <option value="3">Within 3 km</option>
                <option value="5">Within 5 km</option>
                <option value="10">Within 10 km</option>
                <option value="20">Within 20 km</option>
              </select>
            </div>

            <div className="flex flex-col justify-between">
              <label className="flex items-center gap-2 text-sm font-medium text-[#1F2421] mt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => updateParam({ verifiedOnly: e.target.checked })}
                  className="rounded border-[#D8D1C5] text-[#2F6F5E]"
                />
                Verified lenders only
              </label>
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchParams(new URLSearchParams());
                }}
                className="text-left text-xs text-[#C45D3E] hover:underline mt-1"
              >
                Reset all filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {isLoading ? (
        <LoadingState message="Finding items in Bhopal..." />
      ) : isError ? (
        <ErrorState onRetry={refetch} />
      ) : !data?.items?.length ? (
        <EmptyState
          title="No matching listings found"
          description="Try broadening your search keywords, price range, or category."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearchInput('');
                setSearchParams(new URLSearchParams());
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : viewMode === 'map' ? (
        <div className="space-y-4">
          <MapPreview items={data.items} height="h-[480px]" />
          <p className="text-xs text-[#6B736E]">
            Markers show approximate neighborhood zones (~400m precision). Exact pickup details are shared only after booking confirmation.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.items.map((item) => (
              <ListingCard key={item._id} listing={item} />
            ))}
          </div>
          <Pagination
            page={data.page}
            total={data.total}
            limit={data.limit}
            onPageChange={(nextPage) => updateParam({ page: nextPage })}
          />
        </div>
      )}
    </div>
  );
}
