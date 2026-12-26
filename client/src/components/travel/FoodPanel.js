import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Utensils,
  Sparkles,
  RefreshCw,
  Star,
  MapPin,
  Clock,
  ExternalLink,
  Plus,
  AlertCircle
} from 'lucide-react';
import { FOOD_INTERESTS } from '../../constants/travelOptions';
import {
  PanelCard,
  PanelHeader,
  PanelTitle,
  PanelSubtitle,
  Field,
  Label,
  Select,
  Button,
  Badge,
  NoticeBanner,
  EmptyBox,
  CheckboxGrid,
  CheckboxLabel,
  Grid,
  formatMoney
} from './travelStyles';

const PlaceCard = styled.div`
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
  overflow: hidden;
  background-color: ${props => props.theme.colors.surface};
  display: flex;
  flex-direction: column;
`;

const PhotoFrame = styled.div`
  height: 165px;
  background: linear-gradient(135deg, #e0e7ff, #f3f4f6);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6b7280;
  font-size: 0.82rem;
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
`;

const PlaceBody = styled.div`
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  flex: 1;
`;

function PlacePhoto({ photo, alt }) {
  const [url, setUrl] = useState(photo && !photo.name ? photo.proxyPath : null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!photo) return undefined;
    if (!photo.name) {
      setUrl(photo.proxyPath || null);
      return undefined;
    }
    axios
      .get('/api/travel/places/photo', { params: { name: photo.name } })
      .then((res) => {
        if (!cancelled && res.data?.url) setUrl(res.data.url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [photo]);

  if (!photo || failed || !url) {
    return (
      <PhotoFrame>
        <Utensils size={28} style={{ opacity: 0.4 }} />
      </PhotoFrame>
    );
  }
  return (
    <PhotoFrame>
      <img src={url} alt={alt} onError={() => setFailed(true)} />
    </PhotoFrame>
  );
}

const FoodPanel = ({ trip, travel, onUpdated }) => {
  const savedDiet = typeof travel?.foodPreferences?.diet === 'string'
    ? travel.foodPreferences.diet
    : travel?.foodPreferences?.diet?.diet || 'non-vegetarian';
  const savedInterests = travel?.foodPreferences?.interests || [];

  const [diet, setDiet] = useState(savedDiet);
  const [interests, setInterests] = useState(savedInterests);
  const [saving, setSaving] = useState(false);
  const [discovering, setDiscovering] = useState(false);
  const [addSelection, setAddSelection] = useState({});

  const restaurantsData = travel?.restaurants || null;
  const places = restaurantsData?.places || [];
  const days = trip?.itinerary || [];

  const toggleInterest = (id) => {
    setInterests((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleSaveAndDiscover = async () => {
    setSaving(true);
    try {
      const res = await axios.put('/api/travel/food-preferences', {
        tripId: trip.id || trip._id,
        diet,
        interests,
        refresh: true
      });
      toast.success(
        res.data?.places?.length
          ? `Updated preferences and found ${res.data.places.length} places.`
          : 'Food preferences saved.'
      );
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update food preferences');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscover = async (refresh = true) => {
    setDiscovering(true);
    try {
      const res = await axios.post('/api/travel/restaurants', {
        tripId: trip.id || trip._id,
        refresh
      });
      toast.success(
        res.data?.places?.length
          ? `Found ${res.data.places.length} restaurant(s).`
          : (res.data?.message || 'No restaurants returned.')
      );
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Restaurant discovery failed');
    } finally {
      setDiscovering(false);
    }
  };

  const handleAddRestaurant = async (place) => {
    const choice = addSelection[place.id] || { dayIndex: 0, meal: 'lunch' };
    try {
      const res = await axios.post('/api/travel/itinerary/restaurant/add', {
        tripId: trip.id || trip._id,
        placeId: place.id,
        dayIndex: Number(choice.dayIndex),
        meal: choice.meal
      });
      toast.success(`Added ${place.name} to Day ${Number(choice.dayIndex) + 1} (${choice.meal}).`);
      await onUpdated(res.data);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not add restaurant');
    }
  };

  return (
    <div>
      <PanelCard>
        <PanelHeader>
          <div>
            <PanelTitle>
              <Utensils size={20} />
              Food Preferences & AI Cuisine Guidance
            </PanelTitle>
            <PanelSubtitle>
              Gemini interprets your tastes into search queries. Ratings, prices, photos, and opening hours come strictly from Google Places or SerpAPI.
            </PanelSubtitle>
          </div>
          {restaurantsData?.freshness && (
            <Badge className={restaurantsData.freshness}>
              {restaurantsData.provider ? `${restaurantsData.provider} • ` : ''}
              {restaurantsData.freshness}
            </Badge>
          )}
        </PanelHeader>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Field style={{ maxWidth: 260 }}>
            <Label>Dietary Preference</Label>
            <Select value={diet} onChange={(e) => setDiet(e.target.value)}>
              <option value="non-vegetarian">Non-Vegetarian</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="halal">Halal</option>
            </Select>
          </Field>

          <div>
            <Label style={{ display: 'block', marginBottom: '0.4rem' }}>Food & Meal Interests</Label>
            <CheckboxGrid>
              {FOOD_INTERESTS.map((item) => (
                <CheckboxLabel key={item.id}>
                  <input
                    type="checkbox"
                    checked={interests.includes(item.id)}
                    onChange={() => toggleInterest(item.id)}
                  />
                  <span>{item.label}</span>
                </CheckboxLabel>
              ))}
            </CheckboxGrid>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Button className="primary" onClick={handleSaveAndDiscover} disabled={saving}>
              <Sparkles size={15} />
              {saving ? 'Updating & Searching...' : 'Save Preferences & Discover'}
            </Button>
            <Button className="secondary" onClick={() => handleDiscover(true)} disabled={discovering}>
              <RefreshCw size={15} />
              {discovering ? 'Refreshing...' : 'Refresh Results'}
            </Button>
          </div>
        </div>
      </PanelCard>

      {restaurantsData?.interpretation?.cuisineNotes && (
        <NoticeBanner className="info">
          <Sparkles size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>
              {restaurantsData.interpretation.aiUsed ? 'Gemini Cuisine Strategy: ' : 'Search Strategy: '}
            </strong>
            {restaurantsData.interpretation.cuisineNotes}
          </div>
        </NoticeBanner>
      )}

      {restaurantsData?.message && (
        <NoticeBanner className={restaurantsData.configured === false || restaurantsData.freshness === 'unavailable' ? 'error' : 'info'}>
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>{restaurantsData.message}</div>
        </NoticeBanner>
      )}

      <PanelCard>
        <PanelHeader style={{ marginBottom: '0.85rem' }}>
          <PanelTitle>Restaurant Recommendations ({places.length})</PanelTitle>
        </PanelHeader>

        {places.length === 0 ? (
          <EmptyBox>
            No live restaurant results loaded yet. Click &ldquo;Save Preferences &amp; Discover&rdquo; to search using Google Places or SerpAPI.
            Missing ratings, menus, or opening hours are never fabricated.
          </EmptyBox>
        ) : (
          <Grid $min="290px">
            {places.map((place) => {
              const sel = addSelection[place.id] || { dayIndex: 0, meal: 'lunch' };
              return (
                <PlaceCard key={place.id}>
                  <PlacePhoto photo={place.photos?.[0]} alt={place.name} />
                  <PlaceBody>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>{place.name}</h3>
                      {place.openNow === true && <Badge className="live">Open now</Badge>}
                      {place.openNow === false && <Badge className="error">Closed now</Badge>}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center', fontSize: '0.84rem', color: '#4B5563' }}>
                      {place.primaryType && <Badge className="neutral">{place.primaryType}</Badge>}
                      {place.rating != null && (
                        <span>
                          <Star size={13} color="#F59E0B" style={{ verticalAlign: 'middle', marginRight: 2 }} />
                          <strong>{place.rating}</strong>
                          {place.reviewCount != null ? ` (${place.reviewCount})` : ''}
                        </span>
                      )}
                      {place.priceLevelLabel && <span>• {place.priceLevelLabel}</span>}
                    </div>

                    {place.priceRange?.start && (
                      <div style={{ fontSize: '0.82rem', color: '#065f46' }}>
                        Price range: {formatMoney(place.priceRange.start.amount, place.priceRange.start.currency)}
                        {place.priceRange.end ? ` – ${formatMoney(place.priceRange.end.amount, place.priceRange.end.currency)}` : ''}
                      </div>
                    )}

                    {place.address && (
                      <div style={{ fontSize: '0.82rem', color: '#6B7280' }}>
                        <MapPin size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {place.address}
                      </div>
                    )}

                    {place.openingHours?.weekdayDescriptions?.length > 0 ? (
                      <div style={{ fontSize: '0.78rem', color: '#4B5563' }}>
                        <Clock size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {place.openingHours.weekdayDescriptions[0]}
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.78rem', color: '#92400E' }}>
                        Opening hours not provided by source.
                      </div>
                    )}

                    {place.popularDishes?.length ? (
                      <div style={{ fontSize: '0.8rem' }}>Popular: {place.popularDishes.join(', ')}</div>
                    ) : (
                      <div style={{ fontSize: '0.76rem', color: '#9CA3AF' }}>{place.popularDishesNote}</div>
                    )}

                    {place.reviews?.[0]?.text && (
                      <div style={{ fontSize: '0.78rem', fontStyle: 'italic', color: '#4B5563', borderLeft: '2px solid #E5E7EB', paddingLeft: '0.5rem' }}>
                        &ldquo;{place.reviews[0].text.slice(0, 120)}{place.reviews[0].text.length > 120 ? '…' : ''}&rdquo;
                      </div>
                    )}

                    <div style={{ marginTop: 'auto', paddingTop: '0.6rem', borderTop: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                      {days.length > 0 && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.4rem' }}>
                          <Select
                            value={sel.dayIndex}
                            onChange={(e) => setAddSelection((prev) => ({ ...prev, [place.id]: { ...sel, dayIndex: e.target.value } }))}
                            style={{ padding: '0.4rem', fontSize: '0.8rem' }}
                          >
                            {days.map((d, idx) => (
                              <option key={d.date || idx} value={idx}>Day {idx + 1}</option>
                            ))}
                          </Select>
                          <Select
                            value={sel.meal}
                            onChange={(e) => setAddSelection((prev) => ({ ...prev, [place.id]: { ...sel, meal: e.target.value } }))}
                            style={{ padding: '0.4rem', fontSize: '0.8rem' }}
                          >
                            <option value="breakfast">Breakfast</option>
                            <option value="lunch">Lunch</option>
                            <option value="desserts">Desserts</option>
                            <option value="dinner">Dinner</option>
                          </Select>
                        </div>
                      )}
                      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                        {days.length > 0 && (
                          <Button className="primary" style={{ flex: 1, fontSize: '0.8rem' }} onClick={() => handleAddRestaurant(place)}>
                            <Plus size={13} />
                            Add to Itinerary
                          </Button>
                        )}
                        {place.mapsUrl && (
                          <Button as="a" href={place.mapsUrl} target="_blank" rel="noreferrer" className="secondary" style={{ fontSize: '0.8rem' }}>
                            <ExternalLink size={13} />
                            Directions
                          </Button>
                        )}
                      </div>
                    </div>
                  </PlaceBody>
                </PlaceCard>
              );
            })}
          </Grid>
        )}
      </PanelCard>
    </div>
  );
};

export default FoodPanel;
