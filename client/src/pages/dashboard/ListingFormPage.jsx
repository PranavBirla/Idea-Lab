import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { BHOPAL_AREAS, CONDITION_LABELS } from '../../utils/format';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ImageUploader } from '../../components/ui/ImageUploader';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { LoadingState } from '../../components/ui/States';

function buildInitialForm(existingListing, defaultCategoryId) {
  if (!existingListing) {
    return {
      title: '',
      description: '',
      category: defaultCategoryId || '',
      subcategory: '',
      condition: 'GOOD',
      brand: '',
      modelName: '',
      estimatedReplacementValue: 5000,
      isFree: false,
      hourly: '',
      daily: 200,
      weekly: '',
      monthly: '',
      securityDeposit: 1000,
      minDurationHours: 4,
      maxDurationDays: 30,
      city: 'Bhopal',
      area: 'Arera Colony',
      exactAddress: '',
      lat: 23.2165,
      lng: 77.4342,
      accessoriesText: '',
      usageGuidelines: '',
      images: [],
      status: 'PUBLISHED',
    };
  }
  return {
    title: existingListing.title || '',
    description: existingListing.description || '',
    category: existingListing.category?._id || existingListing.category || defaultCategoryId || '',
    subcategory: existingListing.subcategory || '',
    condition: existingListing.condition || 'GOOD',
    brand: existingListing.brand || '',
    modelName: existingListing.modelName || '',
    estimatedReplacementValue: existingListing.estimatedReplacementValue || 5000,
    isFree: Boolean(existingListing.pricing?.isFree),
    hourly: existingListing.pricing?.hourly ?? '',
    daily: existingListing.pricing?.daily ?? '',
    weekly: existingListing.pricing?.weekly ?? '',
    monthly: existingListing.pricing?.monthly ?? '',
    securityDeposit: existingListing.securityDeposit ?? 0,
    minDurationHours: existingListing.minDurationHours ?? 4,
    maxDurationDays: existingListing.maxDurationDays ?? 30,
    city: existingListing.pickupLocation?.city || 'Bhopal',
    area: existingListing.pickupLocation?.area || 'Arera Colony',
    exactAddress: existingListing.pickupLocation?.exactAddress || '',
    lat: existingListing.pickupLocation?.exactCoordinates?.coordinates?.[1] ?? 23.2599,
    lng: existingListing.pickupLocation?.exactCoordinates?.coordinates?.[0] ?? 77.4126,
    accessoriesText: (existingListing.accessoriesIncluded || []).join(', '),
    usageGuidelines: existingListing.usageGuidelines || '',
    images: existingListing.images || [],
    status: existingListing.status === 'DRAFT' ? 'DRAFT' : 'PUBLISHED',
  };
}

function ListingFormInner({ id, isEdit, existingListing, categories }) {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [saving, setSaving] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const [form, setForm] = useState(() =>
    buildInitialForm(existingListing, categories?.[0]?._id)
  );

  const effectiveCategoryId = form.category || categories?.[0]?._id || '';
  const selectedCat = (categories || []).find((c) => c._id === effectiveCategoryId);

  const handleSuggestPricing = async () => {
    if (!effectiveCategoryId || !form.estimatedReplacementValue) return;
    setSuggesting(true);
    try {
      const { data } = await api.post('/pricing/suggest', {
        categoryId: effectiveCategoryId,
        condition: form.condition,
        estimatedReplacementValue: Number(form.estimatedReplacementValue),
      });
      const s = data?.data;
      if (s) {
        setForm((f) => ({
          ...f,
          isFree: false,
          hourly: s.suggestedPricing.hourly,
          daily: s.suggestedPricing.daily,
          weekly: s.suggestedPricing.weekly,
          monthly: s.suggestedPricing.monthly,
          securityDeposit: s.suggestedDeposit,
        }));
        toast.info('Applied category-based suggested INR rates & deposit');
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSuggesting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        category: effectiveCategoryId,
        subcategory: form.subcategory,
        condition: form.condition,
        brand: form.brand,
        modelName: form.modelName,
        estimatedReplacementValue: Number(form.estimatedReplacementValue),
        pricing: {
          isFree: form.isFree,
          hourly: form.hourly !== '' ? Number(form.hourly) : null,
          daily: form.daily !== '' ? Number(form.daily) : null,
          weekly: form.weekly !== '' ? Number(form.weekly) : null,
          monthly: form.monthly !== '' ? Number(form.monthly) : null,
        },
        securityDeposit: form.isFree ? 0 : Number(form.securityDeposit || 0),
        minDurationHours: Number(form.minDurationHours),
        maxDurationDays: Number(form.maxDurationDays),
        pickupLocation: {
          city: form.city,
          area: form.area,
          exactAddress: form.exactAddress,
          lat: Number(form.lat),
          lng: Number(form.lng),
        },
        accessoriesIncluded: form.accessoriesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        usageGuidelines: form.usageGuidelines,
        images: form.images,
        status: form.status,
      };

      if (isEdit) {
        await api.patch(`/listings/${id}`, payload);
        toast.success('Listing updated');
      } else {
        const { data } = await api.post('/listings', payload);
        toast.success(data?.message || 'Listing created');
      }
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      navigate('/dashboard/listings');
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save listing'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">
          {isEdit ? 'Edit Listing' : 'Share an Item in Bhopal'}
        </h1>
        <p className="text-sm text-[#525B56]">
          Add accurate condition, replacement value, and neighborhood details. Your residential address remains private until booking confirmation.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="space-y-4">
          <h2 className="text-base font-semibold">Item Details</h2>
          <Input
            label="Listing Title"
            placeholder="e.g. Sony Alpha a6400 Mirrorless Camera + Kit Lens"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />
          <Textarea
            label="Description"
            rows={4}
            placeholder="Describe condition, ideal uses, and what borrowers should know..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Category"
              value={effectiveCategoryId}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              required
            >
              {(categories || []).map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Select
              label="Subcategory"
              value={form.subcategory}
              onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
            >
              <option value="">Select subcategory</option>
              {(selectedCat?.subcategories || []).map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </Select>
            <Select
              label="Condition"
              value={form.condition}
              onChange={(e) => setForm({ ...form, condition: e.target.value })}
            >
              {Object.entries(CONDITION_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Brand"
              value={form.brand}
              onChange={(e) => setForm({ ...form, brand: e.target.value })}
              placeholder="e.g. Bosch, Sony"
            />
            <Input
              label="Model"
              value={form.modelName}
              onChange={(e) => setForm({ ...form, modelName: e.target.value })}
              placeholder="e.g. GSB 500 RE"
            />
            <Input
              label="Est. Replacement Value (₹)"
              type="number"
              min={100}
              value={form.estimatedReplacementValue}
              onChange={(e) =>
                setForm({ ...form, estimatedReplacementValue: e.target.value })
              }
              required
            />
          </div>
          <Input
            label="Included Accessories (comma-separated)"
            value={form.accessoriesText}
            onChange={(e) => setForm({ ...form, accessoriesText: e.target.value })}
            placeholder="Carry bag, charger, 2 batteries"
          />
          <Textarea
            label="Care & Usage Guidelines"
            value={form.usageGuidelines}
            onChange={(e) => setForm({ ...form, usageGuidelines: e.target.value })}
            placeholder="Any specific care instructions for borrowers..."
          />
        </Card>

        <Card className="space-y-4">
          <ImageUploader
            label="Item Photographs"
            files={form.images}
            onChange={(imgs) => setForm({ ...form, images: imgs })}
          />
        </Card>

        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Rental Pricing &amp; Deposit (INR ₹)</h2>
            <Button
              variant="secondary"
              size="sm"
              loading={suggesting}
              onClick={handleSuggestPricing}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#2F6F5E]" />
              Suggest Fair Pricing
            </Button>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={form.isFree}
              onChange={(e) => setForm({ ...form, isFree: e.target.checked })}
            />
            Share for free (community lend, ₹0 rental &amp; ₹0 deposit)
          </label>

          {!form.isFree && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Input
                  label="Hourly (₹)"
                  type="number"
                  min={0}
                  value={form.hourly}
                  onChange={(e) => setForm({ ...form, hourly: e.target.value })}
                />
                <Input
                  label="Daily (₹)"
                  type="number"
                  min={0}
                  value={form.daily}
                  onChange={(e) => setForm({ ...form, daily: e.target.value })}
                />
                <Input
                  label="Weekly (₹)"
                  type="number"
                  min={0}
                  value={form.weekly}
                  onChange={(e) => setForm({ ...form, weekly: e.target.value })}
                />
                <Input
                  label="Monthly (₹)"
                  type="number"
                  min={0}
                  value={form.monthly}
                  onChange={(e) => setForm({ ...form, monthly: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Security Deposit (₹)"
                  type="number"
                  min={0}
                  value={form.securityDeposit}
                  onChange={(e) =>
                    setForm({ ...form, securityDeposit: e.target.value })
                  }
                />
                <Input
                  label="Min Duration (hours)"
                  type="number"
                  min={1}
                  value={form.minDurationHours}
                  onChange={(e) =>
                    setForm({ ...form, minDurationHours: e.target.value })
                  }
                />
                <Input
                  label="Max Duration (days)"
                  type="number"
                  min={1}
                  value={form.maxDurationDays}
                  onChange={(e) =>
                    setForm({ ...form, maxDurationDays: e.target.value })
                  }
                />
              </div>
            </>
          )}
        </Card>

        <Card className="space-y-4">
          <h2 className="text-base font-semibold">Pickup Neighborhood (Bhopal)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="City"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              required
            />
            <Select
              label="Neighborhood / Locality (Public)"
              value={form.area}
              onChange={(e) => setForm({ ...form, area: e.target.value })}
            >
              {BHOPAL_AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </Select>
          </div>
          <Input
            label="Exact Pickup Address (Private — shared only after confirmation)"
            value={form.exactAddress}
            onChange={(e) => setForm({ ...form, exactAddress: e.target.value })}
            placeholder="House/Flat No, Street, Landmark"
          />
        </Card>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {!isEdit && (
            <Select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="PUBLISHED">Publish immediately</option>
              <option value="DRAFT">Save as draft</option>
            </Select>
          )}
          <div className="flex gap-3 ml-auto">
            <Button
              variant="secondary"
              onClick={() => navigate('/dashboard/listings')}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {isEdit ? 'Save Changes' : 'Save Listing'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function ListingFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { data: categories, isLoading: loadingCats } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data?.data?.categories || [],
  });

  const { data: existingListing, isLoading: loadingExisting } = useQuery({
    queryKey: ['edit-listing', id],
    queryFn: async () => (await api.get(`/listings/${id}`)).data?.data?.listing,
    enabled: isEdit,
  });

  if (loadingCats || (isEdit && loadingExisting)) {
    return <LoadingState message="Loading listing form..." />;
  }

  return (
    <ListingFormInner
      key={existingListing?._id || 'new'}
      id={id}
      isEdit={isEdit}
      existingListing={existingListing}
      categories={categories}
    />
  );
}
