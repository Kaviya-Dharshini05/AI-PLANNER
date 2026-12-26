import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Plane,
  Search,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  GitCompare,
  Luggage,
  ShieldAlert
} from 'lucide-react';
import { TRAVEL_CLASSES } from '../../constants/travelOptions';
import {
  PanelCard,
  PanelHeader,
  PanelTitle,
  PanelSubtitle,
  FormGrid,
  Field,
  Label,
  Input,
  Select,
  Button,
  Badge,
  NoticeBanner,
  EmptyBox,
  formatMoney,
  formatShortDateTime
} from './travelStyles';

const OfferCard = styled.div`
  border: 2px solid ${props => (props.$selected ? props.theme.colors.primary : props.theme.colors.border)};
  border-radius: ${props => props.theme.borderRadius.lg};
  padding: ${props => props.theme.spacing.lg};
  background-color: ${props => (props.$selected ? '#eff6ff40' : props.theme.colors.surface)};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const OfferTop = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
`;

const AirlineGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
`;

const AirlineLogo = styled.img`
  width: 36px;
  height: 36px;
  object-fit: contain;
  border-radius: 6px;
  background: #f8fafc;
  border: 1px solid ${props => props.theme.colors.border};
  padding: 2px;
`;

const PriceBlock = styled.div`
  text-align: right;
  .amount {
    font-size: 1.45rem;
    font-weight: 700;
    color: ${props => props.theme.colors.text};
  }
  .sub {
    font-size: 0.78rem;
    color: ${props => props.theme.colors.textLight};
  }
`;

const ItineraryBlock = styled.div`
  border-top: 1px solid ${props => props.theme.colors.border};
  padding-top: 0.75rem;
  margin-top: 0.75rem;
`;

const SegmentRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.45rem 0;
  font-size: 0.9rem;
`;

const MetaRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem;
  margin-top: 0.85rem;
  padding-top: 0.75rem;
  border-top: 1px solid ${props => props.theme.colors.border};
  font-size: 0.82rem;
  color: ${props => props.theme.colors.textLight};
`;

const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: end;
  margin-bottom: 1rem;
  padding: 0.85rem;
  background-color: ${props => props.theme.colors.background};
  border-radius: ${props => props.theme.borderRadius.md};
`;

const CompareTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.86rem;
  th, td {
    text-align: left;
    padding: 0.65rem 0.75rem;
    border-bottom: 1px solid ${props => props.theme.colors.border};
    vertical-align: top;
  }
  th {
    background-color: ${props => props.theme.colors.background};
    font-weight: 600;
    color: ${props => props.theme.colors.text};
  }
`;

const SuggestionList = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.25rem;
`;

const FlightPanel = ({ trip, travel, onUpdated }) => {
  const savedCriteria = travel?.flightSearch?.search || trip?.preferences?.travel?.criteria || {};
  const [form, setForm] = useState({
    originCity: savedCriteria.originCity || '',
    origin: savedCriteria.origin || '',
    destinationCity: savedCriteria.destinationCity || trip?.destination?.city || '',
    destination: savedCriteria.destination || '',
    departureDate: savedCriteria.departureDate || trip?.startDate || trip?.start_date || '',
    returnDate: savedCriteria.returnDate || trip?.endDate || trip?.end_date || '',
    adults: savedCriteria.adults || trip?.preferences?.travelers || 1,
    travelClass: savedCriteria.travelClass || 'ECONOMY',
    tripType: savedCriteria.tripType || 'round_trip',
    currency: savedCriteria.currency || trip?.budget?.currency || 'USD'
  });

  const [airportSuggestions, setAirportSuggestions] = useState({ field: null, items: [] });
  const [searching, setSearching] = useState(false);
  const [selectingId, setSelectingId] = useState(null);
  const [sortBy, setSortBy] = useState('price');
  const [airlineFilter, setAirlineFilter] = useState('all');
  const [compareIds, setCompareIds] = useState([]);
  const [failedLogos, setFailedLogos] = useState({});

  const flightSearch = travel?.flightSearch || null;
  const offers = useMemo(() => flightSearch?.offers || [], [flightSearch]);
  const selectedId = travel?.selectedFlightId || null;

  useEffect(() => {
    setCompareIds((prev) => prev.filter((id) => offers.some((o) => o.id === id)));
  }, [offers]);

  const airlines = useMemo(() => {
    const map = new Map();
    offers.forEach((offer) => {
      (offer.airlines || []).forEach((a) => {
        if (a?.code && !map.has(a.code)) map.set(a.code, a.name || a.code);
      });
    });
    return [...map.entries()].map(([code, name]) => ({ code, name }));
  }, [offers]);

  const filteredOffers = useMemo(() => {
    const list = airlineFilter === 'all'
      ? offers
      : offers.filter((offer) => (offer.airlines || []).some((a) => a.code === airlineFilter));
    return [...list].sort((a, b) => {
      if (sortBy === 'duration') {
        return (a.totalDurationMinutes ?? Infinity) - (b.totalDurationMinutes ?? Infinity);
      }
      return (a.price?.amount ?? Infinity) - (b.price?.amount ?? Infinity);
    });
  }, [offers, airlineFilter, sortBy]);

  const selectedOffer = offers.find((o) => o.id === selectedId) || null;
  const comparedOffers = offers.filter((o) => compareIds.includes(o.id));

  const lookupAirport = async (field, keyword) => {
    if (!keyword || keyword.trim().length < 2) {
      setAirportSuggestions({ field: null, items: [] });
      return;
    }
    try {
      const res = await axios.get('/api/travel/airports', { params: { keyword } });
      if (res.data?.airports?.length) {
        setAirportSuggestions({ field, items: res.data.airports });
      } else {
        setAirportSuggestions({ field: null, items: [] });
      }
    } catch {
      setAirportSuggestions({ field: null, items: [] });
    }
  };

  const handleSearch = async (e, refresh = false) => {
    if (e) e.preventDefault();
    setSearching(true);
    try {
      const res = await axios.post('/api/travel/flights/search', {
        tripId: trip.id || trip._id,
        ...form,
        adults: Number(form.adults) || 1,
        returnDate: form.tripType === 'round_trip' ? form.returnDate : null,
        refresh
      });
      if (res.data.offers?.length) {
        toast.success(`Found ${res.data.offers.length} flight offers (${res.data.freshness})`);
      } else {
        toast(res.data.message || 'No flight offers returned', { icon: 'ℹ️' });
      }
      await onUpdated();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Flight search failed');
    } finally {
      setSearching(false);
    }
  };

  const handleSelect = async (offerId) => {
    setSelectingId(offerId);
    try {
      const res = await axios.post('/api/travel/flights/select', {
        tripId: trip.id || trip._id,
        offerId
      });
      toast.success('Flight selected for itinerary (not booked).');
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not select flight');
    } finally {
      setSelectingId(null);
    }
  };

  const handleClear = async () => {
    setSelectingId('clear');
    try {
      const res = await axios.post('/api/travel/flights/clear', {
        tripId: trip.id || trip._id
      });
      toast.success('Selected flight cleared.');
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not clear flight');
    } finally {
      setSelectingId(null);
    }
  };

  const toggleCompare = (offerId) => {
    setCompareIds((prev) => {
      if (prev.includes(offerId)) return prev.filter((id) => id !== offerId);
      if (prev.length >= 3) {
        toast('You can compare up to 3 flights side-by-side.');
        return prev;
      }
      return [...prev, offerId];
    });
  };

  return (
    <div>
      <NoticeBanner className="warning">
        <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Search vs Booking:</strong> This module searches live flight quotes from Amadeus or Duffel only.
          Selecting a flight adds it to your itinerary and budget as a <strong>live quote (Not booked)</strong>.
          No ticket is purchased or reserved here.
        </div>
      </NoticeBanner>

      {selectedOffer && (
        <PanelCard>
          <PanelHeader style={{ marginBottom: '0.75rem' }}>
            <div>
              <PanelTitle>
                <CheckCircle2 size={20} color="#10B981" />
                Selected Flight (Not Booked)
              </PanelTitle>
              <PanelSubtitle>
                {(selectedOffer.airlines || []).map((a) => a.name).join(', ')} •{' '}
                {formatMoney(selectedOffer.price?.amount, selectedOffer.price?.currency)} total for{' '}
                {selectedOffer.price?.pricedForPassengers || 1} passenger(s)
              </PanelSubtitle>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Badge className="not_booked">Not booked</Badge>
              <Badge className={selectedOffer.freshness || 'live'}>{selectedOffer.freshness || 'live'}</Badge>
              {selectedOffer.bookingLink?.url && (
                <Button as="a" href={selectedOffer.bookingLink.url} target="_blank" rel="noreferrer" className="secondary">
                  <ExternalLink size={14} />
                  {selectedOffer.bookingLink.label || 'Open Booking Search'}
                </Button>
              )}
              <Button className="danger" onClick={handleClear} disabled={selectingId === 'clear'}>
                <XCircle size={14} />
                Clear Selection
              </Button>
            </div>
          </PanelHeader>
        </PanelCard>
      )}

      <PanelCard>
        <PanelHeader>
          <div>
            <PanelTitle>
              <Plane size={20} />
              Flight Search & Availability
            </PanelTitle>
            <PanelSubtitle>
              Enter 3-letter IATA codes (e.g., DEL, JFK, CDG, LHR). No sample schedules or fake fares are ever shown.
            </PanelSubtitle>
          </div>
          {flightSearch?.freshness && (
            <Badge className={flightSearch.freshness}>
              {flightSearch.provider ? `${flightSearch.provider} • ` : ''}
              {flightSearch.freshness}
            </Badge>
          )}
        </PanelHeader>

        <form onSubmit={(e) => handleSearch(e, false)}>
          <FormGrid>
            <Field>
              <Label>Trip Type</Label>
              <Select value={form.tripType} onChange={(e) => setForm({ ...form, tripType: e.target.value })}>
                <option value="round_trip">Round-trip</option>
                <option value="one_way">One-way</option>
              </Select>
            </Field>
            <Field>
              <Label>Departure City</Label>
              <Input
                placeholder="e.g., New Delhi"
                value={form.originCity}
                onChange={(e) => {
                  setForm({ ...form, originCity: e.target.value });
                  lookupAirport('origin', e.target.value);
                }}
              />
            </Field>
            <Field>
              <Label>Departure Airport (IATA)</Label>
              <Input
                placeholder="e.g., DEL"
                maxLength={3}
                value={form.origin}
                onChange={(e) => setForm({ ...form, origin: e.target.value.toUpperCase() })}
                required
              />
            </Field>
            <Field>
              <Label>Destination City</Label>
              <Input
                placeholder="e.g., Paris"
                value={form.destinationCity}
                onChange={(e) => {
                  setForm({ ...form, destinationCity: e.target.value });
                  lookupAirport('destination', e.target.value);
                }}
              />
            </Field>
            <Field>
              <Label>Destination Airport (IATA)</Label>
              <Input
                placeholder="e.g., CDG"
                maxLength={3}
                value={form.destination}
                onChange={(e) => setForm({ ...form, destination: e.target.value.toUpperCase() })}
                required
              />
            </Field>
            <Field>
              <Label>Departure Date</Label>
              <Input
                type="date"
                value={form.departureDate}
                onChange={(e) => setForm({ ...form, departureDate: e.target.value })}
                required
              />
            </Field>
            {form.tripType === 'round_trip' && (
              <Field>
                <Label>Return Date</Label>
                <Input
                  type="date"
                  value={form.returnDate}
                  min={form.departureDate}
                  onChange={(e) => setForm({ ...form, returnDate: e.target.value })}
                  required
                />
              </Field>
            )}
            <Field>
              <Label>Passengers</Label>
              <Input
                type="number"
                min={1}
                max={9}
                value={form.adults}
                onChange={(e) => setForm({ ...form, adults: e.target.value })}
                required
              />
            </Field>
            <Field>
              <Label>Travel Class</Label>
              <Select value={form.travelClass} onChange={(e) => setForm({ ...form, travelClass: e.target.value })}>
                {TRAVEL_CLASSES.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </Select>
            </Field>
            <Field>
              <Label>Currency</Label>
              <Input
                maxLength={3}
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
              />
            </Field>
          </FormGrid>

          {airportSuggestions.items.length > 0 && (
            <SuggestionList style={{ marginTop: '0.75rem' }}>
              {airportSuggestions.items.map((a) => (
                <Button
                  key={`${a.code}-${a.subType}`}
                  type="button"
                  className="secondary"
                  style={{ fontSize: '0.78rem', padding: '0.35rem 0.6rem' }}
                  onClick={() => {
                    if (airportSuggestions.field === 'origin') {
                      setForm((prev) => ({ ...prev, origin: a.code, originCity: a.city || prev.originCity }));
                    } else {
                      setForm((prev) => ({ ...prev, destination: a.code, destinationCity: a.city || prev.destinationCity }));
                    }
                    setAirportSuggestions({ field: null, items: [] });
                  }}
                >
                  {a.code} — {a.name} {a.city ? `(${a.city})` : ''}
                </Button>
              ))}
            </SuggestionList>
          )}

          <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1rem', flexWrap: 'wrap' }}>
            <Button type="submit" className="primary" disabled={searching}>
              <Search size={16} />
              {searching ? 'Searching...' : 'Search Flights'}
            </Button>
            {flightSearch && (
              <Button type="button" className="secondary" disabled={searching} onClick={() => handleSearch(null, true)}>
                Refresh Live Quotes
              </Button>
            )}
          </div>
        </form>
      </PanelCard>

      {flightSearch?.message && (
        <NoticeBanner className={flightSearch.configured === false || flightSearch.freshness === 'unavailable' ? 'error' : 'info'}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>{flightSearch.message}</div>
        </NoticeBanner>
      )}

      {comparedOffers.length >= 2 && (
        <PanelCard>
          <PanelHeader style={{ marginBottom: '0.75rem' }}>
            <PanelTitle>
              <GitCompare size={20} />
              Flight Comparison ({comparedOffers.length})
            </PanelTitle>
            <Button className="secondary" onClick={() => setCompareIds([])}>Clear Comparison</Button>
          </PanelHeader>
          <div style={{ overflowX: 'auto' }}>
            <CompareTable>
              <thead>
                <tr>
                  <th>Attribute</th>
                  {comparedOffers.map((offer) => (
                    <th key={offer.id}>
                      {(offer.airlines || []).map((a) => a.name).join(', ')}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Total Price</td>
                  {comparedOffers.map((offer) => (
                    <td key={offer.id}>
                      <strong>{formatMoney(offer.price?.amount, offer.price?.currency)}</strong>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Per Traveler (divided)</td>
                  {comparedOffers.map((offer) => (
                    <td key={offer.id}>{formatMoney(offer.price?.perTraveler, offer.price?.currency)}</td>
                  ))}
                </tr>
                <tr>
                  <td>Total Duration</td>
                  {comparedOffers.map((offer) => (
                    <td key={offer.id}>
                      {offer.totalDurationMinutes != null
                        ? `${Math.floor(offer.totalDurationMinutes / 60)}h ${offer.totalDurationMinutes % 60}m`
                        : '—'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Stops</td>
                  {comparedOffers.map((offer) => (
                    <td key={offer.id}>
                      {(offer.itineraries || []).map((it) => `${it.direction}: ${it.stops} stop(s)`).join(' | ')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Baggage</td>
                  {comparedOffers.map((offer) => (
                    <td key={offer.id}>
                      {offer.baggage?.length
                        ? offer.baggage.map((b, idx) => (
                            <div key={idx}>
                              {b.checked?.quantity != null ? `${b.checked.quantity} checked` : ''}
                              {b.checked?.weight ? `${b.checked.weight}${b.checked.weightUnit || 'kg'}` : ''}
                            </div>
                          ))
                        : 'Not provided'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td>Action</td>
                  {comparedOffers.map((offer) => (
                    <td key={offer.id}>
                      <Button
                        className={selectedId === offer.id ? 'success' : 'primary'}
                        onClick={() => handleSelect(offer.id)}
                        disabled={selectingId === offer.id}
                      >
                        {selectedId === offer.id ? 'Selected' : 'Select Flight'}
                      </Button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </CompareTable>
          </div>
        </PanelCard>
      )}

      {offers.length > 0 && (
        <PanelCard>
          <PanelHeader style={{ marginBottom: '0.75rem' }}>
            <PanelTitle>Flight Results ({filteredOffers.length})</PanelTitle>
          </PanelHeader>

          <Toolbar>
            <Field style={{ minWidth: 160 }}>
              <Label>Sort by</Label>
              <Select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="price">Price (lowest first)</option>
                <option value="duration">Duration (shortest first)</option>
              </Select>
            </Field>
            <Field style={{ minWidth: 190 }}>
              <Label>Filter by airline</Label>
              <Select value={airlineFilter} onChange={(e) => setAirlineFilter(e.target.value)}>
                <option value="all">All airlines ({airlines.length})</option>
                {airlines.map((a) => (
                  <option key={a.code} value={a.code}>{a.name} ({a.code})</option>
                ))}
              </Select>
            </Field>
          </Toolbar>

          {filteredOffers.map((offer) => {
            const isSelected = offer.id === selectedId;
            const isCompared = compareIds.includes(offer.id);
            const firstAirline = offer.airlines?.[0];
            const showLogo = firstAirline?.logoUrl && !failedLogos[firstAirline.logoUrl];

            return (
              <OfferCard key={offer.id} $selected={isSelected}>
                <OfferTop>
                  <AirlineGroup>
                    {showLogo ? (
                      <AirlineLogo
                        src={firstAirline.logoUrl}
                        alt={firstAirline.name}
                        onError={() => setFailedLogos((prev) => ({ ...prev, [firstAirline.logoUrl]: true }))}
                      />
                    ) : (
                      <Plane size={26} color="#3B82F6" />
                    )}
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                        {(offer.airlines || []).map((a) => a.name).join(', ')}
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.2rem' }}>
                        <Badge className={offer.freshness || 'live'}>{offer.freshness || 'live'}</Badge>
                        <Badge className="not_booked">Not booked</Badge>
                        {isSelected && <Badge className="confirmed">Selected for trip</Badge>}
                      </div>
                    </div>
                  </AirlineGroup>

                  <PriceBlock>
                    <div className="amount">{formatMoney(offer.price?.amount, offer.price?.currency)}</div>
                    <div className="sub">
                      {formatMoney(offer.price?.perTraveler, offer.price?.currency)} / traveler (divided)
                    </div>
                  </PriceBlock>
                </OfferTop>

                {(offer.itineraries || []).map((itinerary, idx) => (
                  <ItineraryBlock key={idx}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600, color: '#4B5563', marginBottom: '0.35rem' }}>
                      <span style={{ textTransform: 'capitalize' }}>{itinerary.direction} Flight</span>
                      <span>
                        <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {itinerary.durationText || '—'} • {itinerary.stops === 0 ? 'Non-stop' : `${itinerary.stops} stop(s)`}
                      </span>
                    </div>
                    {(itinerary.segments || []).map((seg, sIdx) => (
                      <SegmentRow key={sIdx}>
                        <div>
                          <strong>{seg.flightNumber}</strong> ({seg.airlineName})
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                          <span><strong>{seg.departure?.iata}</strong> {formatShortDateTime(seg.departure?.at)}</span>
                          <ArrowRight size={14} />
                          <span><strong>{seg.arrival?.iata}</strong> {formatShortDateTime(seg.arrival?.at)}</span>
                        </div>
                        <span style={{ color: '#6B7280', fontSize: '0.82rem' }}>{seg.durationText || '—'}</span>
                      </SegmentRow>
                    ))}
                    {(itinerary.layovers || []).map((lay, lIdx) => (
                      <div key={lIdx} style={{ fontSize: '0.8rem', color: '#92400E', background: '#fffbeb', padding: '0.3rem 0.6rem', borderRadius: 6, marginTop: '0.25rem' }}>
                        Layover in {lay.airport}{lay.city ? ` (${lay.city})` : ''}: {lay.durationText}
                      </div>
                    ))}
                  </ItineraryBlock>
                ))}

                <MetaRow>
                  <span>
                    <Luggage size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    {offer.baggage?.length
                      ? offer.baggage.map((b, i) => `Checked: ${b.checked?.quantity ?? b.checked?.weight ?? 'see fare'}`).slice(0, 1).join(', ')
                      : (offer.baggageNote || 'Baggage not specified')}
                  </span>
                  {offer.fareConditions?.refundable != null && (
                    <span>Refundable: {offer.fareConditions.refundable ? 'Yes' : 'No'}</span>
                  )}
                  {offer.fareConditions?.lastTicketingDate && (
                    <span>Last ticketing date: {offer.fareConditions.lastTicketingDate}</span>
                  )}
                </MetaRow>

                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.85rem' }}>
                  <Button
                    className={isSelected ? 'success' : 'primary'}
                    onClick={() => handleSelect(offer.id)}
                    disabled={selectingId === offer.id || isSelected}
                  >
                    {isSelected ? 'Selected in Itinerary' : selectingId === offer.id ? 'Selecting...' : 'Select Flight'}
                  </Button>
                  <Button className="secondary" onClick={() => toggleCompare(offer.id)}>
                    <GitCompare size={14} />
                    {isCompared ? 'Remove from Compare' : 'Compare'}
                  </Button>
                  {offer.bookingLink?.url && (
                    <Button as="a" href={offer.bookingLink.url} target="_blank" rel="noreferrer" className="secondary">
                      <ExternalLink size={14} />
                      {offer.bookingLink.label || 'Booking Search'}
                    </Button>
                  )}
                </div>
              </OfferCard>
            );
          })}
        </PanelCard>
      )}

      {!offers.length && (
        <PanelCard>
          <EmptyBox>
            No live flight results stored for this trip yet. Enter your origin/destination IATA codes above and run a search.
            If Amadeus or Duffel API keys are not configured on the server, no mock flights will be generated.
          </EmptyBox>
        </PanelCard>
      )}
    </div>
  );
};

export default FlightPanel;
