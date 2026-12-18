import { Link } from 'react-router-dom';
import { ShieldCheck, FileCheck, Camera, MessageSquare, HelpCircle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export function HowItWorksPage() {
  const steps = [
    {
      title: '1. Create an account & verify email',
      body: 'Join Saajha with your Bhopal neighborhood details. Every account supports both borrowing and lending.',
    },
    {
      title: '2. Discover or list belongings',
      body: 'Search by neighborhood, category, and dates. Lenders get category-based pricing & deposit suggestions in INR.',
    },
    {
      title: '3. Request dates & get lender approval',
      body: 'Pick pickup and return times in IST. Pending requests never permanently block calendars; dates lock atomically once approved.',
    },
    {
      title: '4. Documented pickup & return',
      body: 'Both borrower and lender confirm handover condition with photos, accessories checklist, and an electronic agreement record.',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#1F2421]">How Saajha Works</h1>
        <p className="mt-2 text-[#525B56]">
          Simple, transparent neighbor-to-neighbor rentals designed for Bhopal.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {steps.map((s) => (
          <Card key={s.title} className="space-y-2">
            <h2 className="text-base font-semibold">{s.title}</h2>
            <p className="text-sm text-[#525B56] leading-relaxed">{s.body}</p>
          </Card>
        ))}
      </div>
      <div className="flex gap-3">
        <Link to="/discover">
          <Button>Browse Bhopal Listings</Button>
        </Link>
        <Link to="/register">
          <Button variant="secondary">Create Account</Button>
        </Link>
      </div>
    </div>
  );
}

export function TrustSafetyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-[#1F2421]">Trust &amp; Safety</h1>
        <p className="mt-2 text-[#525B56]">
          Built on clear verification badges, residential privacy, and documented handovers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="space-y-2">
          <ShieldCheck className="h-5 w-5 text-[#2F6F5E]" />
          <h2 className="text-base font-semibold">Layered verification badges</h2>
          <p className="text-sm text-[#525B56]">
            We show individual verification levels — Email, Phone OTP, College ID, Address, and Identity — and never claim government ID verification unless explicitly completed.
          </p>
        </Card>
        <Card className="space-y-2">
          <FileCheck className="h-5 w-5 text-[#2F6F5E]" />
          <h2 className="text-base font-semibold">Privacy-first pickup locations</h2>
          <p className="text-sm text-[#525B56]">
            Only approximate neighborhood zones (~400m) are displayed publicly. Exact pickup addresses are revealed only to confirmed booking participants.
          </p>
        </Card>
        <Card className="space-y-2">
          <Camera className="h-5 w-5 text-[#C45D3E]" />
          <h2 className="text-base font-semibold">Pickup &amp; return photo evidence</h2>
          <p className="text-sm text-[#525B56]">
            Record item condition, accessories, and existing wear before handover and upon return so expectations are clear on both sides.
          </p>
        </Card>
        <Card className="space-y-2">
          <MessageSquare className="h-5 w-5 text-[#C45D3E]" />
          <h2 className="text-base font-semibold">Support &amp; dispute resolution</h2>
          <p className="text-sm text-[#525B56]">
            Open a structured dispute with evidence against any active or completed booking. Support agents review records fairly without claiming judicial authority.
          </p>
        </Card>
      </div>
    </div>
  );
}

export function TermsPrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-[#1F2421]">Terms &amp; Privacy Policy</h1>
      <Card className="space-y-4 text-sm text-[#3F4742] leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#1F2421]">1. Community Marketplace Role</h2>
          <p>
            Saajha provides a peer-to-peer coordination platform for neighbors in India (starting in Bhopal). In the current phase, Saajha does not hold funds in escrow or act as an insurer or payment custodian.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#1F2421]">2. Prohibited Items</h2>
          <p>
            Firearms, explosives, narcotics, prescription medicines, stolen or counterfeit property, government IDs, and hazardous materials are strictly prohibited.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#1F2421]">3. Data &amp; Residential Privacy</h2>
          <p>
            We never expose your residential address publicly and never store raw Aadhaar numbers or biometric data. Verification documents and dispute evidence are access-controlled for authorized review only.
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#1F2421]">4. Electronic Acknowledgements</h2>
          <p>
            Rental agreements record each party’s acceptance timestamp and a tamper-evident hash for mutual clarity and are not represented as statutory digital signatures under the IT Act.
          </p>
        </section>
      </Card>
    </div>
  );
}

export function ContactSupportPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <h1 className="text-3xl font-bold text-[#1F2421]">Contact &amp; Support</h1>
      <Card className="space-y-4">
        <div className="flex items-start gap-3">
          <HelpCircle className="h-5 w-5 text-[#2F6F5E] shrink-0 mt-0.5" />
          <div className="space-y-1.5 text-sm text-[#525B56]">
            <p className="font-semibold text-[#1F2421]">Need help with a booking, verification, or safety report?</p>
            <p>
              Sign in to submit a tracked support ticket or open a booking dispute directly from your dashboard so our Bhopal support team can inspect the booking timeline and evidence.
            </p>
            <p className="pt-2 text-xs text-[#6B736E]">
              Operating hours: 9:00 AM – 8:00 PM IST · Bhopal, Madhya Pradesh · support@saajha.in
            </p>
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <Link to="/dashboard/support">
            <Button>Open Support Ticket</Button>
          </Link>
          <Link to="/trust-and-safety">
            <Button variant="secondary">Read Safety Guidelines</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}

