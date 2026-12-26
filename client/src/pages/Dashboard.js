import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  MapPin,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Compass,
  Plane,
  CheckCircle2,
  Globe,
  AlertCircle,
  Eye
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatMoney } from '../components/travel/travelStyles';

const DEST_PHOTOS = {
  dubai: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80',
  paris: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=900&q=80',
  italy: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=900&q=80',
  rome: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=900&q=80',
  venice: 'https://images.unsplash.com/photo-1514890547357-a9ee288728e0?auto=format&fit=crop&w=900&q=80',
  switzerland: 'https://images.unsplash.com/photo-1527668752968-14dc70a27c95?auto=format&fit=crop&w=900&q=80',
  japan: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=900&q=80',
  tokyo: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=900&q=80',
  'new york': 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=900&q=80',
  london: 'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=900&q=80'
};

function photoForTrip(trip) {
  const key = `${trip?.destination?.city || ''} ${trip?.destination?.country || ''}`.toLowerCase();
  for (const [term, url] of Object.entries(DEST_PHOTOS)) {
    if (key.includes(term)) return url;
  }
  return 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=900&q=80';
}

const Page = styled.div`
  min-height: calc(100vh - 72px);
  background: ${props => props.theme.colors.background};
  padding: 1.75rem 1.25rem 3rem;
`;

const Shell = styled.div`
  max-width: 1360px;
  margin: 0 auto;
`;

const BentoGrid = styled.div`
  display: grid;
  grid-template-columns: 290px minmax(0, 1fr) 300px;
  gap: 1.25rem;
  align-items: start;

  @media (max-width: 1120px) {
    grid-template-columns: 1fr 1fr;
  }
  @media (max-width: 760px) {
    grid-template-columns: 1fr;
  }
`;

const Card = styled.div`
  background: #ffffff;
  border-radius: 20px;
  border: 1px solid ${props => props.theme.colors.border};
  box-shadow: ${props => props.theme.shadows.md};
  padding: 1.25rem;
  margin-bottom: 1.25rem;
`;

const CardHeading = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.9rem;
  h3 {
    font-size: 1rem;
    font-weight: 700;
    color: ${props => props.theme.colors.text};
    margin: 0;
  }
`;

const CalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
  font-weight: 700;
  font-size: 0.95rem;
`;

const CalNav = styled.button`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: ${props => props.theme.colors.background};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: ${props => props.theme.colors.text};
  &:hover {
    background: #e2e8f0;
  }
`;

const CalGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 0.25rem;
  text-align: center;
  font-size: 0.76rem;

  .dow {
    color: #9ca3af;
    font-weight: 600;
    padding-bottom: 0.35rem;
  }
  .day {
    aspect-ratio: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    font-weight: 500;
    color: ${props => props.theme.colors.text};
  }
  .muted {
    color: #cbd5e1;
  }
  .trip-day {
    background: #e0e7ff;
    color: #3730a3;
    font-weight: 700;
  }
  .today {
    background: #dcfce7;
    color: #166534;
    font-weight: 700;
  }
`;

const RecentItem = styled.button`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.55rem;
  border-radius: 14px;
  background: ${props => (props.$active ? props.theme.colors.background : 'transparent')};
  border: 1px solid ${props => (props.$active ? props.theme.colors.border : 'transparent')};
  text-align: left;
  transition: all 0.15s ease;

  &:hover {
    background: ${props => props.theme.colors.background};
  }

  img {
    width: 48px;
    height: 48px;
    border-radius: 12px;
    object-fit: cover;
    flex-shrink: 0;
  }
`;

const HeroCard = styled(Card)`
  display: grid;
  grid-template-columns: minmax(210px, 44%) 1fr;
  gap: 1.35rem;
  align-items: center;

  @media (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

const HeroImage = styled.img`
  width: 100%;
  height: 215px;
  object-fit: cover;
  border-radius: 16px;
`;

const Pill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.28rem 0.65rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;

  &.mint {
    background: #dcfce7;
    color: #15803d;
  }
  &.lavender {
    background: #eef2ff;
    color: #4338ca;
  }
  &.neutral {
    background: #f1f5f9;
    color: #475569;
  }
`;

const LavenderLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.32rem 0.75rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  background: #eef2ff;
  color: #4338ca;
  text-decoration: none;

  &:hover {
    background: #e0e7ff;
    color: #3730a3;
  }
`;

const StatusRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.85rem;
  padding: 0.35rem 0;
  color: #4b5563;
`;

const KpiRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.9rem;
  margin-bottom: 1.25rem;
`;

const KpiCard = styled.div`
  background: #ffffff;
  border-radius: 20px;
  border: 1px solid ${props => props.theme.colors.border};
  box-shadow: ${props => props.theme.shadows.md};
  padding: 1.1rem;

  .lbl {
    font-size: 0.76rem;
    color: #6b7280;
    margin-bottom: 0.65rem;
  }
  .valRow {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.4rem;
  }
  .num {
    font-size: 2rem;
    font-weight: 800;
    line-height: 1;
    color: #111827;
  }
`;

const MiniGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 0.9rem;
`;

const MiniPhotoCard = styled.div`
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 16px;
  overflow: hidden;
  display: flex;
  gap: 0.75rem;
  padding: 0.55rem;
  align-items: center;

  img {
    width: 72px;
    height: 72px;
    border-radius: 12px;
    object-fit: cover;
    flex-shrink: 0;
  }
`;

const TransportRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.85rem 0;
  border-bottom: 1px solid #f1f5f9;
  &:last-child {
    border-bottom: none;
  }
`;

const ModeCircle = styled.div`
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #eff6ff;
  color: #2563eb;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const LocalNotice = styled.div`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  background: #fffbeb;
  border: 1px solid #fde68a;
  color: #92400e;
  border-radius: 14px;
  padding: 0.65rem 1rem;
  font-size: 0.83rem;
  margin-bottom: 1.25rem;
`;

const formatShortDate = (d) => {
  if (!d) return '';
  return new Date(`${String(d).slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
};

const Dashboard = () => {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [storageMode, setStorageMode] = useState(null);
  const [monthOffset, setMonthOffset] = useState(0);

  useEffect(() => {
    const load = async () => {
      try {
        const [tripsRes, healthRes] = await Promise.all([
          axios.get('/api/trips'),
          axios.get('/api/health').catch(() => ({ data: null }))
        ]);
        const list = tripsRes.data?.trips || [];
        setTrips(list);
        if (list.length) setSelectedId(list[0].id || list[0]._id);
        setStorageMode(healthRes.data?.storage?.mode || null);
      } catch (error) {
        console.error('Error loading trips:', error);
        toast.error('Failed to load trips');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const activeTrip = useMemo(
    () => trips.find((t) => (t.id || t._id) === selectedId) || trips[0] || null,
    [trips, selectedId]
  );

  const countries = useMemo(() => {
    const map = new Map();
    trips.forEach((t) => {
      const c = t.destination?.country || 'Unknown';
      map.set(c, (map.get(c) || 0) + 1);
    });
    return [...map.entries()].map(([name, count]) => ({ name, count }));
  }, [trips]);

  const totalSpent = useMemo(
    () => trips.reduce((sum, trip) => sum + (trip.budget?.summary?.totals?.plannedTotal ?? trip.totalCost ?? 0), 0),
    [trips]
  );

  // Calendar grid for current month + offset
  const calData = useMemo(() => {
    const base = new Date();
    const view = new Date(base.getFullYear(), base.getMonth() + monthOffset, 1);
    const year = view.getFullYear();
    const month = view.getMonth();
    const label = view.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const firstDow = (view.getDay() + 6) % 7; // Mon=0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevDays = new Date(year, month, 0).getDate();

    const tripDates = new Set();
    trips.forEach((t) => {
      const s = new Date(`${String(t.startDate || t.start_date).slice(0, 10)}T00:00:00Z`);
      const e = new Date(`${String(t.endDate || t.end_date).slice(0, 10)}T00:00:00Z`);
      const cur = new Date(s);
      while (cur <= e && !Number.isNaN(cur.getTime())) {
        tripDates.add(cur.toISOString().slice(0, 10));
        cur.setUTCDate(cur.getUTCDate() + 1);
      }
    });

    const todayStr = new Date().toISOString().slice(0, 10);
    const cells = [];
    for (let i = firstDow - 1; i >= 0; i -= 1) {
      cells.push({ day: prevDays - i, muted: true, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        day: d,
        muted: false,
        iso,
        isToday: iso === todayStr,
        isTrip: tripDates.has(iso)
      });
    }
    return { label, cells };
  }, [trips, monthOffset]);

  const handleDelete = async (tripId) => {
    if (!window.confirm('Delete this trip?')) return;
    try {
      await axios.delete(`/api/trips/${tripId}`);
      setTrips((prev) => prev.filter((t) => (t.id || t._id) !== tripId));
      toast.success('Trip deleted');
    } catch {
      toast.error('Failed to delete trip');
    }
  };

  if (loading) {
    return (
      <Page>
        <Shell style={{ textAlign: 'center', paddingTop: '5rem', color: '#6b7280' }}>
          Loading your travel workspace...
        </Shell>
      </Page>
    );
  }

  const activeCurrency = activeTrip?.budget?.currency || 'USD';
  const activeActivities = (activeTrip?.itinerary || []).flatMap((d) => d.activities || []);
  const flightOffer = (activeTrip?.preferences?.travel?.flightCache?.offers || []).find(
    (f) => f.id === activeTrip?.preferences?.travel?.selectedFlightId
  );

  return (
    <Page>
      <Shell>
        {storageMode === 'local_dev_fallback' && (
          <LocalNotice>
            <AlertCircle size={16} />
            <span>
              <strong>Local Dev Storage Mode:</strong> Supabase is currently unreachable, so your account and trips are stored locally in <code>server/data/local-store.json</code>. Update <code>SUPABASE_URL</code> in <code>server/.env</code> for cloud sync.
            </span>
          </LocalNotice>
        )}

        <BentoGrid>
          {/* LEFT COLUMN: Calendar + Recent Trips */}
          <div>
            <Card>
              <CalHeader>
                <span>{calData.label}</span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <CalNav onClick={() => setMonthOffset((m) => m - 1)} aria-label="Previous month">
                    <ChevronLeft size={14} />
                  </CalNav>
                  <CalNav onClick={() => setMonthOffset((m) => m + 1)} aria-label="Next month">
                    <ChevronRight size={14} />
                  </CalNav>
                </div>
              </CalHeader>
              <CalGrid>
                {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
                  <div className="dow" key={d}>{d}</div>
                ))}
                {calData.cells.map((c, idx) => (
                  <div
                    key={idx}
                    className={`day ${c.muted ? 'muted' : ''} ${c.isTrip ? 'trip-day' : ''} ${c.isToday ? 'today' : ''}`}
                  >
                    {c.day}
                  </div>
                ))}
              </CalGrid>
            </Card>

            <Card>
              <CardHeading>
                <h3>Recent Trips</h3>
                <LavenderLink to="/plan-trip">
                  <Plus size={13} /> New
                </LavenderLink>
              </CardHeading>

              {trips.length === 0 ? (
                <div style={{ fontSize: '0.86rem', color: '#6b7280', padding: '0.5rem 0' }}>
                  No trips yet. Create one to populate your travel dashboard.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {trips.map((t) => {
                    const tid = t.id || t._id;
                    return (
                      <RecentItem
                        key={tid}
                        $active={tid === (activeTrip?.id || activeTrip?._id)}
                        onClick={() => setSelectedId(tid)}
                      >
                        <img src={photoForTrip(t)} alt={t.destination?.city || 'Trip'} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {t.destination?.city}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#6b7280' }}>
                            {t.destination?.country}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#9ca3af' }}>
                            {formatShortDate(t.startDate)}
                          </div>
                        </div>
                        <ChevronRight size={15} color="#9ca3af" />
                      </RecentItem>
                    );
                  })}
                </div>
              )}
            </Card>
          </div>

          {/* CENTER COLUMN: Hero Trip Card + Highlights + Transport */}
          <div>
            {activeTrip ? (
              <>
                <HeroCard>
                  <HeroImage src={photoForTrip(activeTrip)} alt={activeTrip.destination?.city} />
                  <div>
                    <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#111827', marginBottom: '0.3rem' }}>
                      {activeTrip.destination?.city} Trip
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.88rem', color: '#6b7280', marginBottom: '0.2rem' }}>
                      <MapPin size={14} /> {activeTrip.destination?.city}, {activeTrip.destination?.country}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: '#6b7280', marginBottom: '0.9rem' }}>
                      {formatShortDate(activeTrip.startDate)} – {formatShortDate(activeTrip.endDate)} • {activeTrip.preferences?.travelers || 1} traveler(s)
                    </div>

                    <StatusRow>
                      <span>Flights</span>
                      <Pill className={flightOffer ? 'mint' : 'neutral'}>
                        {flightOffer ? <><CheckCircle2 size={12} /> Selected (Not booked)</> : 'Not selected'}
                      </Pill>
                    </StatusRow>
                    <StatusRow>
                      <span>Budget</span>
                      <Pill className="mint">
                        {formatMoney(activeTrip.budget?.total || 0, activeCurrency)}
                      </Pill>
                    </StatusRow>
                    <StatusRow>
                      <span>Activities</span>
                      <LavenderLink to={`/explore?city=${encodeURIComponent(activeTrip.destination?.city || '')}&country=${encodeURIComponent(activeTrip.destination?.country || '')}&tripId=${activeTrip.id || activeTrip._id}`}>
                        <Plus size={13} /> Find Activity
                      </LavenderLink>
                    </StatusRow>

                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                      <Link
                        to={`/trip/${activeTrip.id || activeTrip._id}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '0.55rem 1rem',
                          borderRadius: 12,
                          background: '#4361EE',
                          color: '#fff',
                          fontWeight: 600,
                          fontSize: '0.85rem'
                        }}
                      >
                        <Eye size={14} /> Open Travel Dashboard
                      </Link>
                      <button
                        onClick={() => handleDelete(activeTrip.id || activeTrip._id)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '0.55rem 0.85rem',
                          borderRadius: 12,
                          background: '#fef2f2',
                          color: '#dc2626',
                          fontWeight: 600,
                          fontSize: '0.82rem'
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </HeroCard>

                <Card>
                  <CardHeading>
                    <h3>Planned Highlights</h3>
                    <LavenderLink to={`/explore?city=${encodeURIComponent(activeTrip.destination?.city || '')}&country=${encodeURIComponent(activeTrip.destination?.country || '')}&tripId=${activeTrip.id || activeTrip._id}`}>
                      <Compass size={13} /> Explore Activities
                    </LavenderLink>
                  </CardHeading>
                  <MiniGrid>
                    {activeActivities.slice(0, 4).map((act, i) => (
                      <MiniPhotoCard key={i}>
                        <img
                          src={act.image || photoForTrip(activeTrip)}
                          alt={act.activity}
                          onError={(e) => { e.currentTarget.src = photoForTrip(activeTrip); }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {act.activity}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#6b7280' }}>
                            {act.time || 'Scheduled'} • {act.location?.name || activeTrip.destination?.city}
                          </div>
                          <div style={{ marginTop: 4 }}>
                            <Pill className={act.verified ? 'mint' : 'neutral'}>
                              {act.cost != null ? formatMoney(act.cost, act.currency || activeCurrency) : 'Unpriced'}
                            </Pill>
                          </div>
                        </div>
                      </MiniPhotoCard>
                    ))}
                  </MiniGrid>
                </Card>

                <Card>
                  <CardHeading>
                    <h3>Transport</h3>
                    <LavenderLink to={`/trip/${activeTrip.id || activeTrip._id}`}>Manage Routes</LavenderLink>
                  </CardHeading>
                  {flightOffer ? (
                    (flightOffer.itineraries || []).map((it, idx) => (
                      <TransportRow key={idx}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                          <ModeCircle><Plane size={17} /></ModeCircle>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                              {(flightOffer.airlines || []).map((a) => a.name).join(', ')}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'capitalize' }}>
                              {it.direction} • {it.stops === 0 ? 'No transfers' : `${it.stops} stop(s)`}
                            </div>
                          </div>
                        </div>
                        <div style={{ fontSize: '0.86rem', color: '#374151', fontWeight: 600 }}>
                          {it.segments?.[0]?.departure?.iata} → {it.segments?.[it.segments.length - 1]?.arrival?.iata} ({it.durationText || '—'})
                        </div>
                        <Pill className="lavender">Not booked</Pill>
                      </TransportRow>
                    ))
                  ) : (
                    <div style={{ fontSize: '0.88rem', color: '#6b7280', padding: '0.5rem 0' }}>
                      No flight selected yet. Open your trip dashboard to compare live Amadeus/Duffel flight quotes and public transport routes.
                    </div>
                  )}
                </Card>
              </>
            ) : (
              <Card style={{ textAlign: 'center', padding: '3rem 2rem' }}>
                <Compass size={48} color="#4361EE" style={{ marginBottom: '0.75rem' }} />
                <h2 style={{ marginBottom: '0.5rem' }}>Welcome, {user?.name || 'Traveler'}!</h2>
                <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
                  Start by exploring visual activities by destination or generating your first AI itinerary.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Link
                    to="/explore"
                    style={{ padding: '0.7rem 1.2rem', borderRadius: 12, background: '#4361EE', color: '#fff', fontWeight: 600 }}
                  >
                    Explore Activities
                  </Link>
                  <Link
                    to="/plan-trip"
                    style={{ padding: '0.7rem 1.2rem', borderRadius: 12, background: '#eef2ff', color: '#4338ca', fontWeight: 600 }}
                  >
                    Plan New Trip
                  </Link>
                </div>
              </Card>
            )}
          </div>

          {/* RIGHT COLUMN: KPIs + Countries */}
          <div>
            <KpiRow>
              <KpiCard>
                <div className="lbl">Total Trips</div>
                <div className="valRow">
                  <span className="num">{trips.length}</span>
                  <Pill className="mint">+{trips.length}</Pill>
                </div>
              </KpiCard>
              <KpiCard>
                <div className="lbl">Countries</div>
                <div className="valRow">
                  <span className="num">{countries.length}</span>
                  <Pill className="mint"><Globe size={11} /> active</Pill>
                </div>
              </KpiCard>
            </KpiRow>

            <Card>
              <CardHeading>
                <h3>Planned Spend</h3>
              </CardHeading>
              <div style={{ fontSize: '1.9rem', fontWeight: 800, color: '#111827' }}>
                {formatMoney(totalSpent, activeCurrency)}
              </div>
              <div style={{ fontSize: '0.78rem', color: '#6b7280', marginTop: 4 }}>
                Mixed confirmed, live quotes &amp; estimates across all trips
              </div>
            </Card>

            <Card>
              <CardHeading>
                <h3>Countries Planned</h3>
              </CardHeading>
              {countries.length === 0 ? (
                <div style={{ fontSize: '0.84rem', color: '#6b7280' }}>No destinations yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {countries.map((c) => (
                    <div key={c.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.name}</div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: '0.82rem', color: '#6b7280' }}>{c.count}</span>
                        <LavenderLink to={`/explore?country=${encodeURIComponent(c.name)}`}>
                          Explore <ChevronRight size={12} />
                        </LavenderLink>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </BentoGrid>
      </Shell>
    </Page>
  );
};

export default Dashboard;
