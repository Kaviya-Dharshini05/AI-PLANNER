import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import styled, { keyframes } from 'styled-components';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Search,
  Sparkles,
  Clock,
  MapPin,
  Star,
  Plus,
  Eye,
  Check,
  Filter,
  RotateCcw,
  Users,
  Sun,
  CheckCircle2,
  Mountain
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ActivityDetailModal from '../components/travel/ActivityDetailModal';
import { formatCurrency, formatDualPrice, getDestinationCurrency } from '../utils/currency';

const QUICK_DESTINATIONS = [
  { label: 'Dubai', city: 'Dubai', country: 'UAE' },
  { label: 'Switzerland', city: 'Interlaken', country: 'Switzerland' },
  { label: 'New York', city: 'New York', country: 'USA' },
  { label: 'Japan', city: 'Tokyo', country: 'Japan' },
  { label: 'Italy', city: 'Rome', country: 'Italy' }
];

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=900&q=80';

const shimmer = keyframes`
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
`;

const Page = styled.div`
  min-height: calc(100vh - 72px);
  background: ${props => props.theme.colors.background};
  padding: 1.75rem 1.25rem 5rem;
`;

const Shell = styled.div`
  max-width: 1360px;
  margin: 0 auto;
`;

const HeroBar = styled.div`
  background: #ffffff;
  border-radius: 24px;
  border: 1px solid ${props => props.theme.colors.border};
  box-shadow: ${props => props.theme.shadows.md};
  padding: 1.5rem 1.75rem;
  margin-bottom: 1.25rem;
`;

const SearchRow = styled.form`
  display: grid;
  grid-template-columns: 1.2fr 1fr 0.7fr auto;
  gap: 0.75rem;
  margin-top: 1rem;
  align-items: center;

  @media (max-width: 860px) {
    grid-template-columns: 1fr 1fr;
  }
  @media (max-width: 540px) {
    grid-template-columns: 1fr;
  }
`;

const TextInput = styled.input`
  padding: 0.72rem 0.95rem;
  border-radius: 14px;
  border: 1px solid ${props => props.theme.colors.border};
  background: #f8fafc;
  font-size: 0.92rem;
  width: 100%;

  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.primary};
    background: #ffffff;
  }
`;

const SelectInput = styled.select`
  padding: 0.65rem 0.8rem;
  border-radius: 12px;
  border: 1px solid ${props => props.theme.colors.border};
  background: #f8fafc;
  font-size: 0.86rem;
  color: #111827;

  &:focus {
    outline: none;
    border-color: ${props => props.theme.colors.primary};
    background: #ffffff;
  }
`;

const PrimaryBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  padding: 0.74rem 1.35rem;
  border-radius: 14px;
  background: ${props => props.theme.colors.primary};
  color: #ffffff;
  font-size: 0.92rem;
  font-weight: 700;
  white-space: nowrap;

  &:hover:not(:disabled) {
    background: ${props => props.theme.colors.primaryDark};
    transform: translateY(-1px);
  }
  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const QuickChips = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-top: 0.85rem;
  align-items: center;
`;

const Chip = styled.button`
  padding: 0.35rem 0.85rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
  background: ${props => (props.$active ? '#4361EE' : '#eef2ff')};
  color: ${props => (props.$active ? '#ffffff' : '#4338ca')};

  &:hover {
    background: ${props => (props.$active ? '#324EDB' : '#e0e7ff')};
  }
`;

const SectionHeader = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.6rem;
  margin: 1.5rem 0 0.85rem;

  h2 {
    font-size: 1.2rem;
    font-weight: 800;
    color: #111827;
    margin: 0;
  }
`;

const CategoryStrip = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
  gap: 0.75rem;
`;

const CategoryCard = styled.button`
  position: relative;
  height: 112px;
  border-radius: 16px;
  overflow: hidden;
  border: 2.5px solid ${props => (props.$active ? '#4361EE' : 'transparent')};
  box-shadow: ${props => (props.$active ? '0 8px 22px rgba(67, 97, 238, 0.28)' : '0 4px 14px rgba(15, 23, 42, 0.08)')};
  text-align: left;
  padding: 0;
  background: #cbd5e1;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.35s ease;
  }

  &:hover img {
    transform: scale(1.07);
  }

  .scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(15, 23, 42, 0.08) 0%, rgba(15, 23, 42, 0.72) 100%);
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding: 0.65rem 0.75rem;
    color: #ffffff;
  }

  .catName {
    font-size: 0.82rem;
    font-weight: 700;
    line-height: 1.2;
  }

  .checkBadge {
    position: absolute;
    top: 8px;
    right: 8px;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: #4361EE;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
  }
`;

const FilterBar = styled.div`
  background: #ffffff;
  border-radius: 18px;
  border: 1px solid ${props => props.theme.colors.border};
  box-shadow: ${props => props.theme.shadows.sm};
  padding: 1rem 1.2rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.7rem;
  align-items: center;
  margin-bottom: 1.25rem;
`;

const ToggleChip = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.48rem 0.85rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 600;
  border: 1px solid ${props => (props.$active ? '#4361EE' : '#e2e8f0')};
  background: ${props => (props.$active ? '#eef2ff' : '#ffffff')};
  color: ${props => (props.$active ? '#4338ca' : '#475569')};
`;

const ActivitiesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(310px, 1fr));
  gap: 1.2rem;
`;

const ActivityCard = styled.article`
  background: #ffffff;
  border-radius: 20px;
  border: 2px solid ${props => (props.$selected ? '#4361EE' : props.theme.colors.border)};
  box-shadow: ${props => props.theme.shadows.md};
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-3px);
    box-shadow: ${props => props.theme.shadows.lg};
  }
`;

const CardPhotoWrap = styled.div`
  position: relative;
  height: 205px;
  overflow: hidden;
  background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 50%, #e2e8f0 75%);
  background-size: 200% 100%;
  animation: ${shimmer} 1.4s infinite linear;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s ease;
  }

  ${ActivityCard}:hover & img {
    transform: scale(1.06);
  }

  .topBadges {
    position: absolute;
    top: 10px;
    left: 10px;
    right: 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
  }

  .pillDark {
    padding: 0.24rem 0.62rem;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.72);
    color: #fff;
    font-size: 0.72rem;
    font-weight: 600;
    backdrop-filter: blur(4px);
  }

  .selectCircle {
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: ${props => (props.$selected ? '#4361EE' : 'rgba(255,255,255,0.92)')};
    color: ${props => (props.$selected ? '#fff' : '#334155')};
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
  }

  .attrib {
    position: absolute;
    bottom: 8px;
    left: 10px;
    padding: 0.16rem 0.5rem;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.58);
    color: #f8fafc;
    font-size: 0.66rem;
  }
`;

const CardBody = styled.div`
  padding: 1.05rem 1.15rem 1.15rem;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  flex: 1;
`;

const CardActions = styled.div`
  display: flex;
  gap: 0.5rem;
  margin-top: auto;
  padding-top: 0.7rem;
  border-top: 1px solid #f1f5f9;
`;

const FloatingTray = styled.div`
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: #111827;
  color: #ffffff;
  padding: 0.75rem 1.25rem;
  border-radius: 999px;
  box-shadow: 0 18px 40px rgba(15, 23, 42, 0.35);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  z-index: 1200;
`;

const ExploreActivities = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [city, setCity] = useState(searchParams.get('city') || 'Dubai');
  const [country, setCountry] = useState(searchParams.get('country') || 'UAE');
  const [ageSuitability, setAgeSuitability] = useState('');
  const [categories, setCategories] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [activities, setActivities] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);

  // Filters
  const [budgetFilter, setBudgetFilter] = useState('all');
  const [durationFilter, setDurationFilter] = useState('all');
  const [indoorFilter, setIndoorFilter] = useState('all');
  const [adventureFilter, setAdventureFilter] = useState('all');
  const [familyOnly, setFamilyOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState('popular');

  // Selection & trip integration
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeModal, setActiveModal] = useState(null);
  const [trips, setTrips] = useState([]);
  const [selectedTripId, setSelectedTripId] = useState(searchParams.get('tripId') || '');
  const [dayIndex, setDayIndex] = useState(0);
  const [addingId, setAddingId] = useState(null);

  useEffect(() => {
    axios.get('/api/travel/activities/categories')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    axios.get('/api/trips')
      .then((res) => {
        const list = res.data?.trips || [];
        setTrips(list);
        if (!selectedTripId && list.length) {
          setSelectedTripId(list[0].id || list[0]._id);
        }
      })
      .catch(() => {});
  }, [isAuthenticated, selectedTripId]);

  const discover = useCallback(async (overrideCity, overrideCountry, catsOverride) => {
    const targetCity = overrideCity ?? city;
    const targetCountry = overrideCountry ?? country;
    setLoading(true);
    try {
      const res = await axios.post('/api/travel/activities/discover', {
        city: targetCity,
        country: targetCountry,
        categories: catsOverride ?? selectedCategories,
        travelStyle: user?.preferences?.travelType || 'balanced',
        interests: user?.preferences?.activities || [],
        ageSuitability: ageSuitability || undefined,
        budget: user?.preferences?.budget || 'mid',
        verifyLive: true
      });
      setActivities(res.data.activities || []);
      setMeta({
        destination: res.data.destination,
        destinationCurrency: res.data.destinationCurrency || getDestinationCurrency(targetCountry, targetCity),
        exchangeRate: res.data.exchangeRate || null,
        aiUsed: res.data.aiUsed,
        source: res.data.source,
        message: res.data.message,
        verificationEnabled: res.data.verificationEnabled
      });
      setSelectedIds([]);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to load activities');
    } finally {
      setLoading(false);
    }
  }, [city, country, selectedCategories, user, ageSuitability]);

  useEffect(() => {
    discover(searchParams.get('city') || 'Dubai', searchParams.get('country') || 'UAE', []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleCategory = (catId) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const resetFilters = () => {
    setSelectedCategories([]);
    setBudgetFilter('all');
    setDurationFilter('all');
    setIndoorFilter('all');
    setAdventureFilter('all');
    setFamilyOnly(false);
    setMinRating(0);
    setSortBy('popular');
  };

  const filteredActivities = useMemo(() => {
    let list = [...activities];
    if (selectedCategories.length) {
      list = list.filter((a) => selectedCategories.includes(a.category));
    }
    if (budgetFilter !== 'all') {
      list = list.filter((a) => {
        const p = a.priceInINR ?? a.estimatedPrice;
        if (p == null) return false;
        if (budgetFilter === 'free') return p === 0;
        if (budgetFilter === 'budget') return p > 0 && p <= 3500;
        if (budgetFilter === 'mid') return p > 3500 && p <= 8500;
        if (budgetFilter === 'luxury') return p > 8500;
        return true;
      });
    }
    if (durationFilter !== 'all') {
      list = list.filter((a) => {
        const d = a.durationHours || 0;
        if (durationFilter === 'short') return d < 2;
        if (durationFilter === 'medium') return d >= 2 && d <= 4;
        if (durationFilter === 'long') return d > 4;
        return true;
      });
    }
    if (indoorFilter !== 'all') {
      list = list.filter((a) => a.indoorOutdoor === indoorFilter || a.indoorOutdoor === 'both');
    }
    if (adventureFilter !== 'all') {
      list = list.filter((a) => a.adventureLevel === adventureFilter);
    }
    if (familyOnly) {
      list = list.filter((a) => a.familyFriendly);
    }
    if (minRating > 0) {
      list = list.filter((a) => (a.rating ?? 0) >= minRating);
    }
    list.sort((a, b) => {
      if (sortBy === 'rating') return (b.rating ?? -1) - (a.rating ?? -1);
      if (sortBy === 'price-asc') return (a.estimatedPrice ?? Infinity) - (b.estimatedPrice ?? Infinity);
      if (sortBy === 'price-desc') return (b.estimatedPrice ?? -1) - (a.estimatedPrice ?? -1);
      if (sortBy === 'duration') return (a.durationHours ?? 99) - (b.durationHours ?? 99);
      return (b.popularityScore ?? 0) - (a.popularityScore ?? 0);
    });
    return list;
  }, [activities, selectedCategories, budgetFilter, durationFilter, indoorFilter, adventureFilter, familyOnly, minRating, sortBy]);

  const handleAddToTrip = async (activity) => {
    if (!isAuthenticated) {
      toast('Please sign in to add activities to a trip.');
      navigate('/login');
      return;
    }
    if (!selectedTripId) {
      toast('Create a trip first to add activities.');
      navigate('/plan-trip');
      return;
    }
    setAddingId(activity.id);
    try {
      await axios.post('/api/travel/activities/add-to-trip', {
        tripId: selectedTripId,
        dayIndex,
        activity
      });
      toast.success(`Added "${activity.name}" to Day ${dayIndex + 1} (budget recalculated).`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add activity');
    } finally {
      setAddingId(null);
    }
  };

  const handleBatchAdd = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (!selectedTripId) {
      navigate('/plan-trip');
      return;
    }
    let added = 0;
    for (const id of selectedIds) {
      const act = activities.find((a) => a.id === id);
      if (!act) continue;
      try {
        await axios.post('/api/travel/activities/add-to-trip', {
          tripId: selectedTripId,
          dayIndex,
          activity: act
        });
        added += 1;
      } catch (err) {
        toast.error(err.response?.data?.message || `Skipped ${act.name}`);
      }
    }
    if (added > 0) {
      toast.success(`Added ${added} activity/activities to your trip!`);
      setSelectedIds([]);
    }
  };

  const activeTrip = trips.find((t) => (t.id || t._id) === selectedTripId);

  return (
    <Page>
      <Shell>
        {/* HERO SEARCH */}
        <HeroBar>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
            <div>
              <h1 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#111827', margin: 0 }}>
                Explore Activities
              </h1>
              <p style={{ color: '#6b7280', fontSize: '0.94rem', marginTop: 4 }}>
                Visual discovery powered by Gemini AI with verified locations, ratings &amp; real-world photography.
              </p>
            </div>
            {meta && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <span
                  style={{
                    padding: '0.35rem 0.8rem',
                    borderRadius: 999,
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    background: meta.aiUsed ? '#dcfce7' : '#fef3c7',
                    color: meta.aiUsed ? '#15803d' : '#92400e'
                  }}
                >
                  <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                  {meta.aiUsed ? 'Gemini AI Recommendations' : 'Reference Suggestions'}
                  {meta.verificationEnabled ? ' • Provider Verified' : ''}
                </span>
                {meta.destinationCurrency && meta.destinationCurrency !== 'INR' && meta.exchangeRate?.inrPerDestinationUnit && (
                  <span
                    style={{
                      padding: '0.35rem 0.8rem',
                      borderRadius: 999,
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      background: '#eef2ff',
                      color: '#4338ca'
                    }}
                  >
                    1 {meta.destinationCurrency} ≈ {formatCurrency(meta.exchangeRate.inrPerDestinationUnit, 'INR')}
                    {meta.exchangeRate.freshness === 'live' ? ' (live)' : ' (approx)'}
                  </span>
                )}
              </div>
            )}
          </div>

          <SearchRow onSubmit={(e) => { e.preventDefault(); discover(); }}>
            <TextInput
              placeholder="City (e.g., Dubai, Rome, Tokyo)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <TextInput
              placeholder="Country (e.g., UAE, Italy, Japan)"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            />
            <TextInput
              placeholder="Age group (optional)"
              value={ageSuitability}
              onChange={(e) => setAgeSuitability(e.target.value)}
            />
            <PrimaryBtn type="submit" disabled={loading}>
              <Search size={16} />
              {loading ? 'Discovering...' : 'Discover Activities'}
            </PrimaryBtn>
          </SearchRow>

          <QuickChips>
            <span style={{ fontSize: '0.78rem', color: '#6b7280', fontWeight: 600 }}>Popular:</span>
            {QUICK_DESTINATIONS.map((d) => (
              <Chip
                key={d.label}
                type="button"
                $active={city.toLowerCase() === d.city.toLowerCase() && country.toLowerCase() === d.country.toLowerCase()}
                onClick={() => {
                  setCity(d.city);
                  setCountry(d.country);
                  discover(d.city, d.country, selectedCategories);
                }}
              >
                {d.label}
              </Chip>
            ))}
          </QuickChips>
        </HeroBar>

        {/* 15 PHOTOGRAPHIC CATEGORIES */}
        <SectionHeader>
          <h2>Browse 15 Activity Categories</h2>
          {selectedCategories.length > 0 && (
            <button
              onClick={() => setSelectedCategories([])}
              style={{ background: 'transparent', color: '#4361EE', fontSize: '0.84rem', fontWeight: 600 }}
            >
              Clear {selectedCategories.length} selected
            </button>
          )}
        </SectionHeader>

        <CategoryStrip>
          {categories.map((cat) => {
            const active = selectedCategories.includes(cat.id);
            return (
              <CategoryCard key={cat.id} $active={active} onClick={() => toggleCategory(cat.id)}>
                <img
                  src={cat.image}
                  alt={cat.label}
                  loading="lazy"
                  onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
                />
                {active && (
                  <span className="checkBadge"><Check size={13} /></span>
                )}
                <div className="scrim">
                  <div className="catName">{cat.label}</div>
                </div>
              </CategoryCard>
            );
          })}
        </CategoryStrip>

        {/* PERSONALIZED FILTERS */}
        <SectionHeader>
          <h2>
            {meta?.destination ? `Recommended in ${meta.destination}` : 'Recommended Activities'} ({filteredActivities.length})
          </h2>
          {trips.length > 0 && (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: '0.82rem' }}>
              <span style={{ color: '#6b7280', fontWeight: 600 }}>Add to:</span>
              <SelectInput value={selectedTripId} onChange={(e) => setSelectedTripId(e.target.value)}>
                {trips.map((t) => (
                  <option key={t.id || t._id} value={t.id || t._id}>{t.destination?.city} Trip</option>
                ))}
              </SelectInput>
              {activeTrip?.itinerary?.length > 0 && (
                <SelectInput value={dayIndex} onChange={(e) => setDayIndex(Number(e.target.value))}>
                  {activeTrip.itinerary.map((d, i) => (
                    <option key={d.date || i} value={i}>Day {i + 1}</option>
                  ))}
                </SelectInput>
              )}
            </div>
          )}
        </SectionHeader>

        <FilterBar>
          <Filter size={15} color="#6b7280" />
          <SelectInput value={budgetFilter} onChange={(e) => setBudgetFilter(e.target.value)}>
            <option value="all">All Budgets</option>
            <option value="free">Free</option>
            <option value="budget">Budget (≤ ₹3,500)</option>
            <option value="mid">Mid-range (₹3,500–₹8,500)</option>
            <option value="luxury">Luxury (₹8,500+)</option>
          </SelectInput>

          <SelectInput value={durationFilter} onChange={(e) => setDurationFilter(e.target.value)}>
            <option value="all">Any Duration</option>
            <option value="short">Short (&lt; 2h)</option>
            <option value="medium">Medium (2–4h)</option>
            <option value="long">Half / Full Day (4h+)</option>
          </SelectInput>

          <SelectInput value={indoorFilter} onChange={(e) => setIndoorFilter(e.target.value)}>
            <option value="all">Indoor &amp; Outdoor</option>
            <option value="indoor">Indoor Only</option>
            <option value="outdoor">Outdoor Only</option>
          </SelectInput>

          <SelectInput value={adventureFilter} onChange={(e) => setAdventureFilter(e.target.value)}>
            <option value="all">Any Adventure Level</option>
            <option value="easy">Easy</option>
            <option value="moderate">Moderate</option>
            <option value="high">High Thrill</option>
          </SelectInput>

          <SelectInput value={minRating} onChange={(e) => setMinRating(Number(e.target.value))}>
            <option value={0}>Any Rating</option>
            <option value={4}>4.0+ Stars</option>
            <option value={4.5}>4.5+ Stars</option>
          </SelectInput>

          <SelectInput value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="popular">Sort: Popular</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="price-asc">Sort: Price (Low → High)</option>
            <option value="price-desc">Sort: Price (High → Low)</option>
            <option value="duration">Sort: Shortest First</option>
          </SelectInput>

          <ToggleChip $active={familyOnly} onClick={() => setFamilyOnly((v) => !v)}>
            <Users size={13} /> Family-Friendly
          </ToggleChip>

          <ToggleChip onClick={resetFilters}>
            <RotateCcw size={13} /> Reset
          </ToggleChip>
        </FilterBar>

        {meta?.message && (
          <div style={{ fontSize: '0.82rem', color: '#4b5563', marginBottom: '1rem' }}>
            {meta.message}
          </div>
        )}

        {/* ACTIVITY CARDS */}
        {loading ? (
          <ActivitiesGrid>
            {[...Array(6)].map((_, i) => (
              <ActivityCard key={i} style={{ height: 380 }}>
                <CardPhotoWrap />
                <CardBody>
                  <div style={{ height: 18, width: '70%', background: '#e2e8f0', borderRadius: 6 }} />
                  <div style={{ height: 12, width: '90%', background: '#f1f5f9', borderRadius: 6, marginTop: 8 }} />
                  <div style={{ height: 12, width: '60%', background: '#f1f5f9', borderRadius: 6, marginTop: 4 }} />
                </CardBody>
              </ActivityCard>
            ))}
          </ActivitiesGrid>
        ) : filteredActivities.length === 0 ? (
          <HeroBar style={{ textAlign: 'center', color: '#6b7280' }}>
            No activities match your current filters. Try clearing filters or searching another destination.
          </HeroBar>
        ) : (
          <ActivitiesGrid>
            {filteredActivities.map((act) => {
              const selected = selectedIds.includes(act.id);
              return (
                <ActivityCard key={act.id} $selected={selected}>
                  <CardPhotoWrap $selected={selected}>
                    <img
                      src={act.image}
                      alt={act.name}
                      loading="lazy"
                      onError={(e) => { e.currentTarget.src = FALLBACK_IMG; }}
                    />
                    <div className="topBadges">
                      <span className="pillDark">{act.categoryLabel}</span>
                      <button
                        className="selectCircle"
                        onClick={() => toggleSelect(act.id)}
                        title={selected ? 'Deselect' : 'Select for batch add'}
                      >
                        {selected ? <Check size={14} /> : <Plus size={14} />}
                      </button>
                    </div>
                    <span className="attrib">{act.imageAttribution}</span>
                  </CardPhotoWrap>

                  <CardBody>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                        {act.name}
                      </h3>
                      {(() => {
                        const destCur = act.destinationCurrency || meta?.destinationCurrency || getDestinationCurrency(country, city);
                        const dual = act.priceInINR != null
                          ? {
                              primary: act.priceInINR === 0 ? 'Free' : formatCurrency(act.priceInINR, 'INR'),
                              secondary: act.priceInINR > 0 && destCur !== 'INR' && act.priceInDestination != null
                                ? `≈ ${formatCurrency(act.priceInDestination, destCur)}`
                                : null
                            }
                          : formatDualPrice(act.estimatedPrice, act.currency || 'INR', destCur, meta?.exchangeRate?.rates);
                        return (
                          <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <div style={{ fontWeight: 800, color: '#4361EE', fontSize: '0.94rem' }}>
                              {dual.primary}
                            </div>
                            {dual.secondary && (
                              <div style={{ fontSize: '0.73rem', color: '#6b7280', fontWeight: 600 }}>
                                {dual.secondary}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: '0.78rem', color: '#6b7280' }}>
                      <span><MapPin size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />{act.destination}</span>
                      <span><Clock size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />{act.durationText}</span>
                      {act.rating != null && (
                        <span style={{ color: '#b45309', fontWeight: 700 }}>
                          <Star size={12} color="#F59E0B" style={{ verticalAlign: 'middle', marginRight: 2 }} />
                          {act.rating} ({act.reviewCount || 0})
                        </span>
                      )}
                    </div>

                    <p style={{ fontSize: '0.84rem', color: '#4b5563', lineHeight: 1.5, margin: '0.2rem 0' }}>
                      {act.shortDescription}
                    </p>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, fontSize: '0.71rem' }}>
                      <span style={{ background: '#f1f5f9', color: '#334155', padding: '0.2rem 0.55rem', borderRadius: 999, textTransform: 'capitalize' }}>
                        <Sun size={10} style={{ verticalAlign: 'middle', marginRight: 3 }} />{act.indoorOutdoor}
                      </span>
                      <span style={{ background: '#f1f5f9', color: '#334155', padding: '0.2rem 0.55rem', borderRadius: 999, textTransform: 'capitalize' }}>
                        <Mountain size={10} style={{ verticalAlign: 'middle', marginRight: 3 }} />{act.adventureLevel}
                      </span>
                      {act.familyFriendly && (
                        <span style={{ background: '#dcfce7', color: '#15803d', padding: '0.2rem 0.55rem', borderRadius: 999 }}>
                          Family
                        </span>
                      )}
                      {act.verifiedByProvider && (
                        <span style={{ background: '#dcfce7', color: '#15803d', padding: '0.2rem 0.55rem', borderRadius: 999 }}>
                          <CheckCircle2 size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} /> Verified
                        </span>
                      )}
                    </div>

                    {act.openingHours?.length > 0 && (
                      <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                        Hours: {act.openingHours[0]}
                      </div>
                    )}

                    <CardActions>
                      <button
                        onClick={() => setActiveModal(act)}
                        style={{
                          flex: 1,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5,
                          padding: '0.52rem 0.7rem',
                          borderRadius: 11,
                          background: '#eef2ff',
                          color: '#4338ca',
                          fontSize: '0.82rem',
                          fontWeight: 600
                        }}
                      >
                        <Eye size={14} /> View Details
                      </button>
                      <button
                        onClick={() => handleAddToTrip(act)}
                        disabled={addingId === act.id}
                        style={{
                          flex: 1,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 5,
                          padding: '0.52rem 0.7rem',
                          borderRadius: 11,
                          background: '#4361EE',
                          color: '#ffffff',
                          fontSize: '0.82rem',
                          fontWeight: 600
                        }}
                      >
                        <Plus size={14} /> {addingId === act.id ? 'Adding...' : 'Add to Trip'}
                      </button>
                    </CardActions>
                  </CardBody>
                </ActivityCard>
              );
            })}
          </ActivitiesGrid>
        )}

        {/* MULTI-SELECT FLOATING BAR */}
        {selectedIds.length > 0 && (
          <FloatingTray>
            <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>
              {selectedIds.length} activity/activities selected
            </span>
            <button
              onClick={handleBatchAdd}
              style={{
                padding: '0.45rem 0.95rem',
                borderRadius: 999,
                background: '#4361EE',
                color: '#fff',
                fontWeight: 700,
                fontSize: '0.82rem'
              }}
            >
              Add All to Trip Day {dayIndex + 1}
            </button>
            <button
              onClick={() => setSelectedIds([])}
              style={{
                padding: '0.4rem 0.7rem',
                borderRadius: 999,
                background: 'rgba(255,255,255,0.12)',
                color: '#fff',
                fontSize: '0.8rem'
              }}
            >
              Clear
            </button>
          </FloatingTray>
        )}

        <ActivityDetailModal
          activity={activeModal}
          onClose={() => setActiveModal(null)}
          onAdd={handleAddToTrip}
          adding={addingId === activeModal?.id}
          trips={trips}
          selectedTripId={selectedTripId}
          setSelectedTripId={setSelectedTripId}
          dayIndex={dayIndex}
          setDayIndex={setDayIndex}
          destinationCurrency={meta?.destinationCurrency || getDestinationCurrency(country, city)}
          rates={meta?.exchangeRate?.rates || null}
        />
      </Shell>
    </Page>
  );
};

export default ExploreActivities;
