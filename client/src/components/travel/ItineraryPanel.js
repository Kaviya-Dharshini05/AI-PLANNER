import React, { useState } from 'react';
import styled from 'styled-components';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  MapPin,
  Plane,
  Utensils,
  Train,
  Car,
  ShoppingBag,
  Hotel,
  Compass,
  Trash2,
  Edit3,
  Plus,
  Navigation,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Check,
  X,
  ArrowUp,
  ArrowDown
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PRICE_STATUS_LABELS } from '../../constants/travelOptions';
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
  formatMoney
} from './travelStyles';

const DayCard = styled.div`
  background-color: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.borderRadius.lg};
  box-shadow: ${props => props.theme.shadows.md};
  border: 1px solid ${props => props.theme.colors.border};
  margin-bottom: ${props => props.theme.spacing.lg};
  overflow: hidden;
`;

const DayHeader = styled.div`
  background: linear-gradient(135deg, ${props => props.theme.colors.primary}, ${props => props.theme.colors.secondary});
  color: white;
  padding: 1rem 1.25rem;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem;
`;

const ActivityRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
  padding: 0.9rem;
  border-radius: ${props => props.theme.borderRadius.md};
  border: 1px solid ${props => props.theme.colors.border};
  background-color: ${props => {
    if (props.$category === 'flight') return '#eff6ff';
    if (props.$category === 'transport' || props.$category === 'taxi') return '#f0fdf4';
    if (props.$category === 'food') return '#fffbeb';
    return props.theme.colors.background;
  }};
  align-items: flex-start;
`;

function categoryIcon(category) {
  if (category === 'flight') return <Plane size={16} color="#2563EB" />;
  if (category === 'food' || category === 'restaurant') return <Utensils size={16} color="#D97706" />;
  if (category === 'taxi') return <Car size={16} color="#059669" />;
  if (category === 'transport') return <Train size={16} color="#059669" />;
  if (category === 'shopping') return <ShoppingBag size={16} color="#7C3AED" />;
  if (category === 'accommodation' || category === 'hotel') return <Hotel size={16} color="#4F46E5" />;
  return <Compass size={16} color="#3B82F6" />;
}

const formatDate = (dateString) => {
  if (!dateString) return '';
  return new Date(`${dateString}T00:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC'
  });
};

const ItineraryPanel = ({ trip, travel, onUpdated, onPlanRouteFrom }) => {
  const days = trip?.itinerary || [];
  const skipped = travel?.skippedActivities || [];
  const currency = trip?.budget?.currency || 'USD';

  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState({
    dayIndex: 0,
    time: '10:00',
    activity: '',
    category: 'attraction',
    cost: '',
    locationName: '',
    locationAddress: '',
    description: ''
  });
  const [editing, setEditing] = useState(null);
  const [recalculating, setRecalculating] = useState(false);

  const handleAddActivity = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('/api/travel/itinerary/activity/add', {
        tripId: trip.id || trip._id,
        ...newItem,
        dayIndex: Number(newItem.dayIndex)
      });
      toast.success('Activity added and budget recalculated.');
      setNewItem({
        dayIndex: Number(newItem.dayIndex),
        time: '10:00',
        activity: '',
        category: 'attraction',
        cost: '',
        locationName: '',
        locationAddress: '',
        description: ''
      });
      setShowAdd(false);
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add activity');
    }
  };

  const handleSaveEdit = async () => {
    if (!editing) return;
    try {
      const res = await axios.put('/api/travel/itinerary/activity/update', {
        tripId: trip.id || trip._id,
        dayIndex: editing.dayIndex,
        activityIndex: editing.activityIndex,
        patch: {
          time: editing.time,
          activity: editing.activity,
          cost: editing.cost,
          description: editing.description,
          category: editing.category
        }
      });
      toast.success('Activity updated and budget recalculated.');
      setEditing(null);
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not update activity');
    }
  };

  const handleRemove = async (dayIndex, activityIndex) => {
    try {
      const res = await axios.post('/api/travel/itinerary/activity/remove', {
        tripId: trip.id || trip._id,
        dayIndex,
        activityIndex
      });
      toast.success('Itinerary and budget recalculated.');
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not remove activity');
    }
  };

  const handleReorder = async (dayIndex, fromIndex, toIndex) => {
    try {
      const res = await axios.post('/api/travel/itinerary/activity/reorder', {
        tripId: trip.id || trip._id,
        dayIndex,
        fromIndex,
        toIndex
      });
      toast.success('Activity order updated.');
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not reorder activity');
    }
  };

  const handleRecalculate = async (includeRoutes = false) => {
    setRecalculating(true);
    try {
      const res = await axios.post('/api/travel/recalculate', {
        tripId: trip.id || trip._id,
        includeRoutes
      });
      toast.success(includeRoutes ? 'Itinerary, routes, and budget recalculated.' : 'Itinerary and budget recalculated.');
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Recalculation failed');
    } finally {
      setRecalculating(false);
    }
  };

  return (
    <div>
      <PanelCard>
        <PanelHeader style={{ marginBottom: 0 }}>
          <div>
            <PanelTitle>End-to-End Chronological Itinerary</PanelTitle>
            <PanelSubtitle>
              Combines flights, airport transfers, accommodation, meals, sightseeing, and local transport.
              Activities that overlap flight buffers are automatically flagged and skipped.
            </PanelSubtitle>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <Button
              as={Link}
              to={`/explore?city=${encodeURIComponent(trip?.destination?.city || '')}&country=${encodeURIComponent(trip?.destination?.country || '')}&tripId=${trip?.id || trip?._id || ''}`}
              className="secondary"
            >
              <Compass size={15} />
              Explore Activities
            </Button>
            <Button className="primary" onClick={() => setShowAdd((v) => !v)}>
              <Plus size={15} />
              Add Activity
            </Button>
            <Button className="secondary" disabled={recalculating} onClick={() => handleRecalculate(false)}>
              <RefreshCw size={14} />
              Recalculate
            </Button>
            <Button className="secondary" disabled={recalculating} onClick={() => handleRecalculate(true)}>
              <Navigation size={14} />
              Auto-Link Routes
            </Button>
          </div>
        </PanelHeader>
      </PanelCard>

      {showAdd && (
        <PanelCard>
          <PanelHeader style={{ marginBottom: '0.75rem' }}>
            <PanelTitle>Add Custom Activity / Expense</PanelTitle>
          </PanelHeader>
          <form onSubmit={handleAddActivity}>
            <FormGrid>
              <Field>
                <Label>Day</Label>
                <Select value={newItem.dayIndex} onChange={(e) => setNewItem({ ...newItem, dayIndex: e.target.value })}>
                  {days.map((d, idx) => (
                    <option key={d.date || idx} value={idx}>Day {idx + 1} ({d.date})</option>
                  ))}
                </Select>
              </Field>
              <Field>
                <Label>Time</Label>
                <Input type="time" value={newItem.time} onChange={(e) => setNewItem({ ...newItem, time: e.target.value })} />
              </Field>
              <Field>
                <Label>Category</Label>
                <Select value={newItem.category} onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}>
                  <option value="attraction">Sightseeing / Attraction</option>
                  <option value="accommodation">Hotel / Check-in</option>
                  <option value="food">Food / Restaurant</option>
                  <option value="shopping">Shopping</option>
                  <option value="adventure">Adventure</option>
                  <option value="taxi">Taxi / Airport Transfer</option>
                  <option value="other">Other</option>
                </Select>
              </Field>
              <Field>
                <Label>Activity Title</Label>
                <Input
                  placeholder="e.g., Hotel Check-in"
                  value={newItem.activity}
                  onChange={(e) => setNewItem({ ...newItem, activity: e.target.value })}
                  required
                />
              </Field>
              <Field>
                <Label>Location Name</Label>
                <Input
                  placeholder="e.g., Hotel Le Marais"
                  value={newItem.locationName}
                  onChange={(e) => setNewItem({ ...newItem, locationName: e.target.value })}
                />
              </Field>
              <Field>
                <Label>Estimated Cost ({currency})</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="Leave blank if unknown"
                  value={newItem.cost}
                  onChange={(e) => setNewItem({ ...newItem, cost: e.target.value })}
                />
              </Field>
              <Field style={{ gridColumn: '1 / -1' }}>
                <Label>Notes / Description</Label>
                <Input
                  placeholder="Optional details"
                  value={newItem.description}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                />
              </Field>
            </FormGrid>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.85rem' }}>
              <Button type="submit" className="primary">Save Activity</Button>
              <Button type="button" className="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
            </div>
          </form>
        </PanelCard>
      )}

      {skipped.length > 0 && (
        <NoticeBanner className="warning">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>{skipped.length} activity/activities skipped due to flight timing:</strong>
            {skipped.map((item, idx) => (
              <div key={idx} style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
                • {item.date}: {item.activity} — {item.reason}
              </div>
            ))}
          </div>
        </NoticeBanner>
      )}

      {days.length === 0 ? (
        <PanelCard>
          <EmptyBox>No itinerary days available yet.</EmptyBox>
        </PanelCard>
      ) : (
        days.map((day, dayIndex) => (
          <DayCard key={day.date || dayIndex}>
            <DayHeader>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem' }}>Day {dayIndex + 1}</h3>
                <div style={{ fontSize: '0.85rem', opacity: 0.92 }}>{formatDate(day.date)}</div>
              </div>
              <div style={{ textAlign: 'right', fontSize: '0.88rem' }}>
                <strong>Day priced sum: {formatMoney(day.totalCost || 0, currency)}</strong>
                {day.weather?.condition && (
                  <div style={{ fontSize: '0.78rem', opacity: 0.9 }}>
                    {day.weather.condition} • {day.weather.temperature}°C
                  </div>
                )}
              </div>
            </DayHeader>

            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {(day.activities || []).length === 0 ? (
                <EmptyBox>No activities scheduled for this day yet.</EmptyBox>
              ) : (
                day.activities.map((activity, activityIndex) => {
                  const isEditingThis = editing
                    && editing.dayIndex === dayIndex
                    && editing.activityIndex === activityIndex;
                  const status = activity.priceStatus || (activity.verified ? 'live_quote' : 'estimated');
                  const actCurrency = activity.currency || currency;

                  return (
                    <ActivityRow key={`${dayIndex}-${activityIndex}`} $category={activity.category}>
                      <div style={{ minWidth: 68, fontWeight: 700, color: '#2563EB', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        {categoryIcon(activity.category)}
                        {activity.time || '—'}
                      </div>

                      <div style={{ flex: 1, minWidth: 220 }}>
                        {isEditingThis ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <FormGrid>
                              <Input
                                value={editing.time}
                                onChange={(e) => setEditing({ ...editing, time: e.target.value })}
                                placeholder="HH:MM"
                              />
                              <Input
                                value={editing.activity}
                                onChange={(e) => setEditing({ ...editing, activity: e.target.value })}
                                placeholder="Activity title"
                              />
                              <Input
                                type="number"
                                min="0"
                                value={editing.cost}
                                onChange={(e) => setEditing({ ...editing, cost: e.target.value })}
                                placeholder="Cost"
                              />
                            </FormGrid>
                            <Input
                              value={editing.description}
                              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                              placeholder="Description"
                            />
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              <Button className="success" onClick={handleSaveEdit}><Check size={14} />Save</Button>
                              <Button className="secondary" onClick={() => setEditing(null)}><X size={14} />Cancel</Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div style={{ fontWeight: 700, color: '#1F2937', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.4rem' }}>
                              {activity.activity}
                              <Badge className={status}>{PRICE_STATUS_LABELS[status] || status}</Badge>
                              {activity.bookingStatus === 'not_booked' && <Badge className="not_booked">Not booked</Badge>}
                              {activity.verified && <Badge className="live">Provider data</Badge>}
                            </div>
                            {activity.description && (
                              <div style={{ fontSize: '0.84rem', color: '#4B5563', marginTop: '0.2rem' }}>
                                {activity.description}
                              </div>
                            )}
                            {activity.openingHoursNote && (
                              <div style={{ fontSize: '0.78rem', color: '#92400E', marginTop: '0.2rem' }}>
                                {activity.openingHoursNote}
                              </div>
                            )}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.35rem', fontSize: '0.8rem', color: '#6B7280' }}>
                              {activity.location?.name && (
                                <span>
                                  <MapPin size={12} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                                  {activity.location.name}
                                  {activity.distanceMeters != null ? ` (${(activity.distanceMeters / 1000).toFixed(1)} km straight-line)` : ''}
                                </span>
                              )}
                              {activity.stations?.length > 0 && (
                                <span>Stops: {activity.stations.slice(0, 4).join(' → ')}</span>
                              )}
                              {activity.mapsUrl && (
                                <a href={activity.mapsUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                  <ExternalLink size={12} /> Maps
                                </a>
                              )}
                            </div>
                          </>
                        )}
                      </div>

                      {!isEditingThis && (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.45rem' }}>
                          <div style={{ fontWeight: 700, color: activity.cost != null ? '#065F46' : '#6B7280', fontSize: '0.92rem' }}>
                            {activity.cost != null ? formatMoney(activity.cost, actCurrency) : 'Unpriced'}
                          </div>
                          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                            {!activity.flightId && activityIndex > 0 && (
                              <Button
                                className="secondary"
                                style={{ padding: '0.3rem 0.45rem', fontSize: '0.75rem' }}
                                title="Move earlier"
                                onClick={() => handleReorder(dayIndex, activityIndex, activityIndex - 1)}
                              >
                                <ArrowUp size={12} />
                              </Button>
                            )}
                            {!activity.flightId && activityIndex < day.activities.length - 1 && (
                              <Button
                                className="secondary"
                                style={{ padding: '0.3rem 0.45rem', fontSize: '0.75rem' }}
                                title="Move later"
                                onClick={() => handleReorder(dayIndex, activityIndex, activityIndex + 1)}
                              >
                                <ArrowDown size={12} />
                              </Button>
                            )}
                            {activity.location?.name && activity.category !== 'transport' && activity.category !== 'flight' && (
                              <Button
                                className="secondary"
                                style={{ padding: '0.3rem 0.55rem', fontSize: '0.75rem' }}
                                title="Plan route from this location"
                                onClick={() => onPlanRouteFrom(activity.location.address || activity.location.name)}
                              >
                                <Navigation size={12} /> Route
                              </Button>
                            )}
                            {!activity.flightId && (
                              <Button
                                className="secondary"
                                style={{ padding: '0.3rem 0.55rem', fontSize: '0.75rem' }}
                                onClick={() => setEditing({
                                  dayIndex,
                                  activityIndex,
                                  time: activity.time || '',
                                  activity: activity.activity || '',
                                  cost: activity.cost ?? '',
                                  description: activity.description || '',
                                  category: activity.category || 'attraction'
                                })}
                              >
                                <Edit3 size={12} />
                              </Button>
                            )}
                            <Button
                              className="danger"
                              style={{ padding: '0.3rem 0.55rem', fontSize: '0.75rem' }}
                              onClick={() => handleRemove(dayIndex, activityIndex)}
                            >
                              <Trash2 size={12} />
                            </Button>
                          </div>
                        </div>
                      )}
                    </ActivityRow>
                  );
                })
              )}
            </div>
          </DayCard>
        ))
      )}
    </div>
  );
};

export default ItineraryPanel;
