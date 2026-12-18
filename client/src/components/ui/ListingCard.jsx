import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Star } from 'lucide-react';
import { CONDITION_LABELS, formatInr } from '../../utils/format';
import { Badge } from './Badge';

export function ListingCard({ listing }) {
  const imageUrl =
    listing.images?.[0]?.url ||
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80';

  const owner = listing.owner || {};
  const isVerifiedLender =
    owner.verification?.phoneVerified ||
    owner.verification?.identityStatus === 'APPROVED' ||
    owner.verification?.collegeIdStatus === 'APPROVED';

  const primaryPrice = listing.pricing?.isFree
    ? 'Free to borrow'
    : listing.pricing?.daily
    ? `${formatInr(listing.pricing.daily)} / day`
    : listing.pricing?.hourly
    ? `${formatInr(listing.pricing.hourly)} / hr`
    : listing.pricing?.weekly
    ? `${formatInr(listing.pricing.weekly)} / wk`
    : `${formatInr(listing.pricing?.monthly || 0)} / mo`;

  return (
    <Link
      to={`/listings/${listing._id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-[#E4DFD7] bg-white transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3EFE8]">
        <img
          src={imageUrl}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          loading="lazy"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {listing.category?.name && (
            <Badge tone="neutral" className="bg-white/95 backdrop-blur-xs">
              {listing.category.name}
            </Badge>
          )}
        </div>
        {listing.distanceKm !== undefined && (
          <div className="absolute bottom-2.5 right-2.5 rounded-md bg-black/70 px-2 py-0.5 text-xs font-medium text-white">
            ~{listing.distanceKm} km away
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-semibold text-[#1F2421] line-clamp-2 group-hover:text-[#2F6F5E] transition-colors">
              {listing.title}
            </h3>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-xs text-[#6B736E]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#C45D3E]" />
              {listing.pickupLocation?.area}, {listing.pickupLocation?.city}
            </span>
            <span>·</span>
            <span>{CONDITION_LABELS[listing.condition] || listing.condition}</span>
          </div>
        </div>

        <div className="pt-2 border-t border-[#F0ECE4] flex items-center justify-between">
          <div>
            <p className="text-base font-bold text-[#1F2421]">{primaryPrice}</p>
            {listing.securityDeposit > 0 && !listing.pricing?.isFree && (
              <p className="text-xs text-[#6B736E]">
                Deposit {formatInr(listing.securityDeposit)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-[#525B56]">
            {isVerifiedLender && (
              <span
                className="inline-flex items-center gap-1 rounded-md bg-[#E9F2EE] px-1.5 py-0.5 text-[#225447] font-medium"
                title="Verified neighbor"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified
              </span>
            )}
            {owner.stats?.ratingCount > 0 && (
              <span className="inline-flex items-center gap-0.5 font-medium text-[#1F2421]">
                <Star className="h-3.5 w-3.5 fill-[#D99B26] text-[#D99B26]" />
                {owner.stats.ratingAvg}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

