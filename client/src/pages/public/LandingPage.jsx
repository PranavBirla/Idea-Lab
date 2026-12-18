import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  CalendarCheck,
  MapPin,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api } from '../../services/api';
import { Button } from '../../components/ui/Button';
import { ListingCard } from '../../components/ui/ListingCard';
import { LoadingState } from '../../components/ui/States';

export function LandingPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data } = await api.get('/categories');
      return data?.data?.categories || [];
    },
  });

  const { data: recentData, isLoading: loadingRecent } = useQuery({
    queryKey: ['listings-landing-recent'],
    queryFn: async () => {
      const { data } = await api.get('/listings?sort=recent&limit=6');
      return data?.data?.items || [];
    },
  });

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set('q', searchTerm.trim());
    navigate(`/discover?${params.toString()}`);
  };

  return (
    <div>
      {/* Editorial Hero */}
      <section className="border-b border-[#E4DFD7] bg-[#F3EFE8]/55">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-md border border-[#CBE0D7] bg-[#E9F2EE] px-3 py-1 text-xs font-medium text-[#225447]">
              <MapPin className="h-3.5 w-3.5" />
              Now active across Bhopal neighborhoods
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#1F2421] leading-[1.12]">
              Borrow what you need from verified neighbors.{' '}
              <span className="font-serif-accent italic font-normal text-[#2F6F5E]">
                Lend what sits idle.
              </span>
            </h1>
            <p className="text-base sm:text-lg text-[#525B56] max-w-2xl leading-relaxed">
              Saajha is Bhopal’s community sharing marketplace for cameras, tools, instruments, camping gear, and study equipment — with clear rental terms, lender approval, and documented handovers.
            </p>

            <form
              onSubmit={handleSearch}
              className="flex flex-col sm:flex-row gap-2.5 max-w-xl"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78807B]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Try DSLR camera, Bosch drill, camping tent, guitar..."
                  className="w-full rounded-lg border border-[#D8D1C5] bg-white pl-10 pr-4 py-3 text-sm text-[#1F2421] placeholder:text-[#8E9691] focus:outline-none focus:ring-2 focus:ring-[#2F6F5E]/25 focus:border-[#2F6F5E]"
                />
              </div>
              <Button type="submit" size="lg" className="shrink-0">
                Search Bhopal
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#525B56] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#2F6F5E]" />
                Email, phone &amp; college ID checks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarCheck className="h-4 w-4 text-[#2F6F5E]" />
                Conflict-free date reservations
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-[#2F6F5E]" />
                Direct peer-to-peer handovers
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-3">
                <div className="overflow-hidden rounded-xl border border-[#E4DFD7] bg-white aspect-[4/5]">
                  <img
                    src="https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=700&q=80"
                    alt="Camera gear ready to borrow"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="rounded-xl border border-[#E4DFD7] bg-white p-3.5">
                  <p className="text-xs text-[#6B736E]">Arera Colony · MP Nagar</p>
                  <p className="text-sm font-semibold text-[#1F2421] mt-0.5">
                    Transparent INR rates &amp; deposits
                  </p>
                </div>
              </div>
              <div className="space-y-3 pt-6">
                <div className="rounded-xl border border-[#E4DFD7] bg-white p-3.5">
                  <p className="text-xs text-[#6B736E]">Documented Handover</p>
                  <p className="text-sm font-semibold text-[#1F2421] mt-0.5">
                    Pickup &amp; return condition photos
                  </p>
                </div>
                <div className="overflow-hidden rounded-xl border border-[#E4DFD7] bg-white aspect-[4/5]">
                  <img
                    src="https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=700&q=80"
                    alt="Camping gear for weekend trips"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1F2421]">
              Browse by category
            </h2>
            <p className="text-sm text-[#525B56] mt-1">
              Everyday equipment shared responsibly across Bhopal.
            </p>
          </div>
          <Link
            to="/discover"
            className="text-sm font-medium text-[#2F6F5E] hover:underline inline-flex items-center gap-1"
          >
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {(catData || []).slice(0, 10).map((cat) => (
            <Link
              key={cat._id}
              to={`/discover?category=${cat.slug}`}
              className="rounded-xl border border-[#E4DFD7] bg-white px-4 py-3.5 hover:border-[#2F6F5E] transition-colors"
            >
              <p className="text-sm font-semibold text-[#1F2421]">{cat.name}</p>
              <p className="text-xs text-[#6B736E] mt-1 line-clamp-1">
                {cat.subcategories?.slice(0, 2).join(' · ') || 'Community gear'}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Listings */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#1F2421]">
              Recently shared in Bhopal
            </h2>
            <p className="text-sm text-[#525B56] mt-1">
              Exact residential addresses stay private until your booking is confirmed.
            </p>
          </div>
          <Link
            to="/discover"
            className="text-sm font-medium text-[#2F6F5E] hover:underline inline-flex items-center gap-1"
          >
            Explore marketplace <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingRecent ? (
          <LoadingState message="Loading nearby listings..." />
        ) : recentData?.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentData.map((item) => (
              <ListingCard key={item._id} listing={item} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-[#E4DFD7] bg-white p-8 text-center">
            <p className="text-sm text-[#525B56]">
              Be among the first neighbors in Bhopal to share an item on Saajha.
            </p>
            <Link to="/dashboard/listings/new" className="inline-block mt-4">
              <Button>Lend your first item</Button>
            </Link>
          </div>
        )}
      </section>

      {/* How Community Sharing Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-2xl border border-[#E4DFD7] bg-white p-6 sm:p-10">
          <div className="max-w-2xl mb-8">
            <h2 className="text-xl sm:text-2xl font-bold text-[#1F2421]">
              Built for neighbor-to-neighbor trust
            </h2>
            <p className="text-sm text-[#525B56] mt-1.5">
              Every rental follows a clear lifecycle with written terms, condition photos, and human support if anything goes wrong.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#E9F2EE] text-xs font-bold text-[#225447]">
                1
              </span>
              <h3 className="text-base font-semibold">Request with exact dates</h3>
              <p className="text-sm text-[#525B56] leading-relaxed">
                Pick pickup and return times in IST. See transparent rental charges and expected deposits upfront before sending a request.
              </p>
            </div>
            <div className="space-y-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#E9F2EE] text-xs font-bold text-[#225447]">
                2
              </span>
              <h3 className="text-base font-semibold">Lender approves &amp; reserves</h3>
              <p className="text-sm text-[#525B56] leading-relaxed">
                Lenders review your verified profile and approve. Dates lock atomically so double-bookings never happen.
              </p>
            </div>
            <div className="space-y-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#E9F2EE] text-xs font-bold text-[#225447]">
                3
              </span>
              <h3 className="text-base font-semibold">Documented handover &amp; return</h3>
              <p className="text-sm text-[#525B56] leading-relaxed">
                Both parties confirm condition with photos at pickup and return, then exchange honest community reviews.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
