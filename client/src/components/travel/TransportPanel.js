import React, { useState } from 'react';
import styled from 'styled-components';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Train,
  Bus,
  Car,
  Footprints,
  Navigation,
  Clock,
  AlertCircle,
  Trash2,
  CheckCircle2,
  MapPin
} from 'lucide-react';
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
  Grid,
  formatMoney,
  formatShortTime
} from './travelStyles';

const OptionCard = styled.div`
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
  padding: ${props => props.theme.spacing.lg};
  background-color: ${props => props.theme.colors.surface};
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
`;

const StepLine = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.82rem;
  color: ${props => props.theme.colors.textLight};
  padding: 0.3rem 0.5rem;
  background-color: ${props => props.theme.colors.background};
  border-radius: 6px;
`;

const TRANSPORT_LABELS = {
  bus: 'Bus',
  metro: 'Metro',
  local_train: 'Local train',
  intercity_train: 'Intercity train',
  airport_shuttle: 'Airport shuttle',
  taxi: 'Taxi / Driving',
  walking: 'Walking',
  ferry: 'Ferry',
  public_transit: 'Public transit'
};

const ROUTE_LABEL_TEXT = {
  fastest: 'Fastest route',
  cheapest: 'Cheapest route',
  most_convenient: 'Most convenient'
};

function modeIcon(type) {
  if (type === 'bus' || type === 'airport_shuttle') return <Bus size={16} />;
  if (type === 'taxi') return <Car size={16} />;
  if (type === 'walking') return <Footprints size={16} />;
  return <Train size={16} />;
}

const TransportPanel = ({ trip, travel, onUpdated, prefillOrigin }) => {
  const days = trip?.itinerary || [];
  const [form, setForm] = useState({
    origin: prefillOrigin || travel?.routes?.origin || '',
    destination: travel?.routes?.destination || '',
    dayIndex: 0,
    departureTime: ''
  });
  const [loading, setLoading] = useState(false);
  const [selectingId, setSelectingId] = useState(null);

  const lastSearch = travel?.routes || null;
  const routePlan = travel?.routePlan || [];

  const handlePlan = async (e) => {
    e.preventDefault();
    if (!form.origin.trim() || !form.destination.trim()) {
      toast.error('Enter both starting location and destination.');
      return;
    }
    setLoading(true);
    try {
      const selectedDay = days[Number(form.dayIndex)];
      const isoDeparture = form.departureTime
        ? new Date(form.departureTime).toISOString()
        : selectedDay?.date
          ? new Date(`${selectedDay.date}T09:00:00Z`).toISOString()
          : undefined;
      const res = await axios.post('/api/travel/routes', {
        tripId: trip.id || trip._id,
        origin: form.origin.trim(),
        destination: form.destination.trim(),
        departureTime: isoDeparture,
        dayIndex: Number(form.dayIndex),
        date: selectedDay?.date || null
      });
      if (res.data?.result?.options?.length) {
        toast.success(`Found ${res.data.result.options.length} route option(s).`);
      } else {
        toast(res.data?.result?.message || 'No routes returned.', { icon: 'ℹ️' });
      }
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Route planning failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = async (option) => {
    setSelectingId(option.id);
    try {
      const selectedDay = days[Number(form.dayIndex)];
      const res = await axios.post('/api/travel/routes/select', {
        tripId: trip.id || trip._id,
        date: selectedDay?.date || lastSearch?.departureTime?.slice(0, 10) || trip.startDate,
        dayIndex: Number(form.dayIndex),
        origin: lastSearch?.origin || form.origin,
        destination: lastSearch?.destination || form.destination,
        optionId: option.id
      });
      toast.success('Route updated in itinerary and budget recalculated.');
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update route');
    } finally {
      setSelectingId(null);
    }
  };

  const handleRemoveRoute = async (route) => {
    try {
      const res = await axios.delete('/api/travel/routes', {
        data: {
          tripId: trip.id || trip._id,
          date: route.date,
          origin: route.origin,
          destination: route.destination
        }
      });
      toast.success('Route removed from itinerary.');
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not remove route');
    }
  };

  const stops = [];
  days.forEach((day) => {
    (day.activities || []).forEach((a) => {
      const name = a.location?.address || a.location?.name;
      if (name && a.category !== 'transport' && !stops.includes(name)) {
        stops.push(name);
      }
    });
  });

  return (
    <div>
      <PanelCard>
        <PanelHeader>
          <div>
            <PanelTitle>
              <Navigation size={20} />
              Public Transportation & Local Route Planner
            </PanelTitle>
            <PanelSubtitle>
              Supports buses, metro, local trains, intercity trains, airport shuttles, taxis, and walking via Google Routes API.
            </PanelSubtitle>
          </div>
          {lastSearch?.freshness && (
            <Badge className={lastSearch.freshness}>
              {lastSearch.provider ? `${lastSearch.provider} • ` : ''}
              {lastSearch.freshness}
            </Badge>
          )}
        </PanelHeader>

        <form onSubmit={handlePlan}>
          <FormGrid>
            <Field>
              <Label>Starting Location</Label>
              <Input
                list="trip-stops"
                placeholder="e.g., CDG Airport or hotel"
                value={form.origin}
                onChange={(e) => setForm({ ...form, origin: e.target.value })}
                required
              />
            </Field>
            <Field>
              <Label>Destination</Label>
              <Input
                list="trip-stops"
                placeholder="e.g., Eiffel Tower"
                value={form.destination}
                onChange={(e) => setForm({ ...form, destination: e.target.value })}
                required
              />
            </Field>
            <Field>
              <Label>Trip Day</Label>
              <Select value={form.dayIndex} onChange={(e) => setForm({ ...form, dayIndex: e.target.value })}>
                {days.map((d, idx) => (
                  <option key={d.date || idx} value={idx}>Day {idx + 1} ({d.date})</option>
                ))}
              </Select>
            </Field>
            <Field>
              <Label>Departure Time (optional)</Label>
              <Input
                type="datetime-local"
                value={form.departureTime}
                onChange={(e) => setForm({ ...form, departureTime: e.target.value })}
              />
            </Field>
          </FormGrid>

          <datalist id="trip-stops">
            {stops.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>

          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Button type="submit" className="primary" disabled={loading}>
              <Navigation size={15} />
              {loading ? 'Planning...' : 'Find Routes'}
            </Button>
          </div>
        </form>
      </PanelCard>

      {lastSearch?.message && (
        <NoticeBanner className={lastSearch.configured === false || lastSearch.freshness === 'unavailable' ? 'error' : 'info'}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <div>{lastSearch.message}</div>
            {lastSearch.unavailableLabels?.length > 0 && (
              <div style={{ marginTop: '0.35rem', fontSize: '0.82rem' }}>
                {lastSearch.unavailableLabels.map((u, i) => (
                  <div key={i}>• <strong>{u.label}:</strong> {u.reason}</div>
                ))}
              </div>
            )}
          </div>
        </NoticeBanner>
      )}

      {lastSearch?.options?.length > 0 && (
        <PanelCard>
          <PanelHeader style={{ marginBottom: '0.85rem' }}>
            <div>
              <PanelTitle>Route Options</PanelTitle>
              <PanelSubtitle>
                {lastSearch.origin} → {lastSearch.destination}
              </PanelSubtitle>
            </div>
          </PanelHeader>

          <Grid $min="280px">
            {lastSearch.options.map((option) => (
              <OptionCard key={option.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700 }}>
                    {modeIcon(option.transportationType)}
                    {TRANSPORT_LABELS[option.transportationType] || option.transportationType}
                  </div>
                  <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                    {(option.labels || [option.label]).filter(Boolean).map((lbl) => (
                      <Badge key={lbl} className={lbl === 'cheapest' ? 'live' : lbl === 'fastest' ? 'info' : 'neutral'}>
                        {ROUTE_LABEL_TEXT[lbl] || lbl}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div style={{ fontSize: '0.88rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <div><Clock size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />Duration: <strong>{option.durationText || '—'}</strong></div>
                  <div>Distance: {option.distanceText || '—'} • Transfers: {option.transfers ?? '—'}</div>
                  {(option.departureTime || option.arrivalTime) && (
                    <div>Depart: {formatShortTime(option.departureTime)} • Arrive: {formatShortTime(option.arrivalTime)}</div>
                  )}
                  <div>
                    Fare:{' '}
                    {option.fare?.amount != null ? (
                      <>
                        <strong>{formatMoney(option.fare.amount, option.fare.currency)}</strong>{' '}
                        <Badge className="live_quote">Live quote</Badge>
                      </>
                    ) : (
                      <span style={{ color: '#6B7280' }}>{option.fareNote || 'Not provided'}</span>
                    )}
                  </div>
                </div>

                {option.stations?.length > 0 && (
                  <div style={{ fontSize: '0.8rem', color: '#4B5563' }}>
                    <MapPin size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                    Stops: {option.stations.slice(0, 5).join(' → ')}
                  </div>
                )}

                {option.steps?.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', marginTop: '0.2rem' }}>
                    {option.steps.slice(0, 6).map((step, sIdx) => (
                      <StepLine key={sIdx}>
                        {modeIcon(step.mode)}
                        <span>
                          {step.lineName ? `${step.lineName} ` : `${TRANSPORT_LABELS[step.mode] || step.mode} `}
                          {step.departureStop && step.arrivalStop ? `(${step.departureStop} → ${step.arrivalStop})` : ''}
                          {step.durationMinutes != null ? ` • ${step.durationMinutes}m` : ''}
                        </span>
                      </StepLine>
                    ))}
                  </div>
                )}

                <Button
                  className="primary"
                  style={{ marginTop: 'auto' }}
                  onClick={() => handleSelectOption(option)}
                  disabled={selectingId === option.id}
                >
                  <CheckCircle2 size={14} />
                  {selectingId === option.id ? 'Adding...' : 'Use Route in Itinerary'}
                </Button>
              </OptionCard>
            ))}
          </Grid>

          {lastSearch.coverageNotes?.length > 0 && (
            <div style={{ marginTop: '0.85rem', fontSize: '0.8rem', color: '#6B7280' }}>
              {lastSearch.coverageNotes.map((note, idx) => (
                <div key={idx}>• {note}</div>
              ))}
            </div>
          )}
        </PanelCard>
      )}

      <PanelCard>
        <PanelHeader style={{ marginBottom: '0.75rem' }}>
          <PanelTitle>Saved Routes in Itinerary ({routePlan.length})</PanelTitle>
        </PanelHeader>
        {routePlan.length === 0 ? (
          <EmptyBox>
            No transportation legs attached yet. Plan a route between your airport, hotel, or attractions above.
          </EmptyBox>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {routePlan.map((route, idx) => (
              <div
                key={`${route.date}-${route.origin}-${route.destination}-${idx}`}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                  padding: '0.85rem',
                  border: '1px solid #E5E7EB',
                  borderRadius: 8
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>
                    {TRANSPORT_LABELS[route.transportationType] || route.transportationType}: {route.origin} → {route.destination}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#6B7280' }}>
                    {route.date || 'Unscheduled'} • {route.durationText || '—'} • {route.distanceText || '—'} •{' '}
                    {route.transfers ?? 0} transfer(s) •{' '}
                    {route.fare?.amount != null ? formatMoney(route.fare.amount, route.fare.currency) : 'Fare unavailable'}
                  </div>
                </div>
                <Button className="danger" onClick={() => handleRemoveRoute(route)}>
                  <Trash2 size={14} />
                  Remove
                </Button>
              </div>
            ))}
          </div>
        )}
      </PanelCard>
    </div>
  );
};

export default TransportPanel;
