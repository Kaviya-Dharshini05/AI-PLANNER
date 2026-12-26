import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  DollarSign,
  Users,
  Clock,
  ArrowLeft,
  Share2,
  Sun,
  Cloud,
  CloudRain,
  Star,
  Plane,
  Train,
  Utensils,
  Wallet,
  Server,
  ListChecks
} from 'lucide-react';
import ItineraryPanel from '../components/travel/ItineraryPanel';
import FlightPanel from '../components/travel/FlightPanel';
import TransportPanel from '../components/travel/TransportPanel';
import FoodPanel from '../components/travel/FoodPanel';
import BudgetPanel from '../components/travel/BudgetPanel';
import CapabilitiesPanel from '../components/travel/CapabilitiesPanel';
import { formatMoney } from '../components/travel/travelStyles';

const TripDetailsContainer = styled.div`
  min-height: 100vh;
  background-color: ${props => props.theme.colors.background};
  padding: ${props => props.theme.spacing.xl} 0;
`;

const Container = styled.div`
  max-width: 1240px;
  margin: 0 auto;
  padding: 0 ${props => props.theme.spacing.md};
`;

const Header = styled(motion.div)`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${props => props.theme.spacing.lg};
  margin-bottom: ${props => props.theme.spacing.xl};
`;

const BackButton = styled.button`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  padding: ${props => props.theme.spacing.sm} ${props => props.theme.spacing.md};
  background-color: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  color: ${props => props.theme.colors.text};
  cursor: pointer;

  &:hover {
    background-color: ${props => props.theme.colors.background};
  }
`;

const HeaderContent = styled.div`
  flex: 1;
  min-width: 240px;
`;

const Title = styled.h1`
  font-size: 2.15rem;
  font-weight: 700;
  color: ${props => props.theme.colors.text};
  margin-bottom: 0.2rem;
`;

const Subtitle = styled.p`
  color: ${props => props.theme.colors.textLight};
  font-size: 1rem;
`;

const ActionButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.6rem 1rem;
  border-radius: ${props => props.theme.borderRadius.md};
  font-weight: 600;
  cursor: pointer;
  background-color: ${props => props.theme.colors.surface};
  color: ${props => props.theme.colors.text};
  border: 1px solid ${props => props.theme.colors.border};

  &:hover {
    background-color: ${props => props.theme.colors.background};
  }
`;

const TripInfo = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: ${props => props.theme.spacing.md};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const InfoCard = styled.div`
  background-color: ${props => props.theme.colors.surface};
  padding: ${props => props.theme.spacing.md} ${props => props.theme.spacing.lg};
  border-radius: ${props => props.theme.borderRadius.lg};
  box-shadow: ${props => props.theme.shadows.sm};
  border: 1px solid ${props => props.theme.colors.border};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.md};
`;

const InfoIcon = styled.div`
  width: 44px;
  height: 44px;
  background: linear-gradient(135deg, ${props => props.theme.colors.primary}, ${props => props.theme.colors.secondary});
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  flex-shrink: 0;
`;

const InfoLabel = styled.div`
  color: ${props => props.theme.colors.textLight};
  font-size: 0.78rem;
`;

const InfoValue = styled.div`
  font-weight: 700;
  color: ${props => props.theme.colors.text};
  font-size: 1.05rem;
`;

const WeatherCard = styled.div`
  background-color: ${props => props.theme.colors.surface};
  padding: 0.9rem 1.2rem;
  border-radius: ${props => props.theme.borderRadius.lg};
  border: 1px solid ${props => props.theme.colors.border};
  margin-bottom: ${props => props.theme.spacing.lg};
  display: flex;
  align-items: center;
  gap: 0.75rem;
`;

const TabsBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-bottom: ${props => props.theme.spacing.lg};
  padding: 0.4rem;
  background-color: ${props => props.theme.colors.surface};
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.lg};
`;

const TabButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.65rem 1rem;
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  border: none;
  background-color: ${props => (props.$active ? props.theme.colors.primary : 'transparent')};
  color: ${props => (props.$active ? '#FFFFFF' : props.theme.colors.textLight)};

  &:hover {
    background-color: ${props => (props.$active ? props.theme.colors.primaryDark : props.theme.colors.background)};
    color: ${props => (props.$active ? '#FFFFFF' : props.theme.colors.text)};
  }
`;

const TABS = [
  { id: 'itinerary', label: 'Complete Itinerary', icon: ListChecks },
  { id: 'flights', label: 'Flights', icon: Plane },
  { id: 'transport', label: 'Transportation', icon: Train },
  { id: 'food', label: 'Food & Restaurants', icon: Utensils },
  { id: 'budget', label: 'Budget & Expenses', icon: Wallet },
  { id: 'services', label: 'Services & API Status', icon: Server }
];

const TripDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [budget, setBudget] = useState(null);
  const [travel, setTravel] = useState(null);
  const [capabilities, setCapabilities] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('itinerary');
  const [routeOriginPrefill, setRouteOriginPrefill] = useState('');

  const loadDashboard = useCallback(async () => {
    const response = await axios.get(`/api/travel/dashboard/${id}`);
    setTrip(response.data.trip);
    setBudget(response.data.budget);
    setTravel(response.data.travel);
    setCapabilities(response.data.capabilities);
    return response.data.trip;
  }, [id]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const loadedTrip = await loadDashboard();
        if (active && loadedTrip?.destination?.city) {
          axios
            .get(`/api/weather/${encodeURIComponent(loadedTrip.destination.city)}/${encodeURIComponent(loadedTrip.destination.country || '')}`)
            .then((res) => {
              if (active) setWeather(res.data);
            })
            .catch(() => {});
        }
      } catch (error) {
        console.error('Error loading travel dashboard:', error);
        toast.error(error.response?.data?.message || 'Failed to load trip details');
        if (active) navigate('/dashboard');
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [id, loadDashboard, navigate]);

  const handleUpdated = async (payload) => {
    if (payload?.trip) {
      setTrip(payload.trip);
      if (payload.budget) setBudget(payload.budget);
    }
    try {
      await loadDashboard();
    } catch {
      // Keep local update if refresh briefly fails
    }
  };

  const handlePlanRouteFrom = (origin) => {
    setRouteOriginPrefill(origin);
    setActiveTab('transport');
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(`${String(dateString).slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC'
    });
  };

  const getDuration = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    return Math.max(Math.ceil(diffTime / (1000 * 60 * 60 * 24)), 1);
  };

  const getWeatherIcon = (condition) => {
    const c = condition?.toLowerCase() || '';
    if (c.includes('rain')) return <CloudRain size={22} color="#3B82F6" />;
    if (c.includes('cloud')) return <Cloud size={22} color="#6B7280" />;
    return <Sun size={22} color="#F59E0B" />;
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Trip to ${trip.destination.city}, ${trip.destination.country}`,
          text: `Check out my trip itinerary to ${trip.destination.city}!`,
          url: window.location.href
        });
      } catch {
        // User cancelled share
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Trip link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <TripDetailsContainer>
        <Container>
          <div style={{ textAlign: 'center', padding: '4rem 0', color: '#6B7280' }}>
            Loading unified travel dashboard...
          </div>
        </Container>
      </TripDetailsContainer>
    );
  }

  if (!trip) {
    return (
      <TripDetailsContainer>
        <Container>
          <div style={{ textAlign: 'center', padding: '4rem 0' }}>Trip not found</div>
        </Container>
      </TripDetailsContainer>
    );
  }

  const currency = budget?.currency || trip.budget?.currency || 'USD';
  const plannedTotal = budget?.totals?.plannedTotal ?? trip.totalCost ?? 0;

  return (
    <TripDetailsContainer>
      <Container>
        <Header initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <BackButton onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={18} />
            Back
          </BackButton>

          <HeaderContent>
            <Title>{trip.destination.city}, {trip.destination.country}</Title>
            <Subtitle>
              {formatDate(trip.startDate)} – {formatDate(trip.endDate)} • {getDuration(trip.startDate, trip.endDate)} day(s)
            </Subtitle>
          </HeaderContent>

          <ActionButton onClick={handleShare}>
            <Share2 size={16} />
            Share
          </ActionButton>
        </Header>

        <TripInfo>
          <InfoCard>
            <InfoIcon><DollarSign size={20} /></InfoIcon>
            <div>
              <InfoLabel>Trip Budget</InfoLabel>
              <InfoValue>{formatMoney(trip.budget?.total || 0, currency)}</InfoValue>
            </div>
          </InfoCard>

          <InfoCard>
            <InfoIcon><Wallet size={20} /></InfoIcon>
            <div>
              <InfoLabel>Planned Total (Mixed)</InfoLabel>
              <InfoValue>{formatMoney(plannedTotal, currency)}</InfoValue>
            </div>
          </InfoCard>

          <InfoCard>
            <InfoIcon><Users size={20} /></InfoIcon>
            <div>
              <InfoLabel>Travelers / Type</InfoLabel>
              <InfoValue style={{ textTransform: 'capitalize' }}>
                {trip.preferences?.travelers || 1} • {trip.preferences?.travelType || 'solo'}
              </InfoValue>
            </div>
          </InfoCard>

          <InfoCard>
            <InfoIcon><Clock size={20} /></InfoIcon>
            <div>
              <InfoLabel>Duration</InfoLabel>
              <InfoValue>{getDuration(trip.startDate, trip.endDate)} day(s)</InfoValue>
            </div>
          </InfoCard>

          <InfoCard>
            <InfoIcon><Star size={20} /></InfoIcon>
            <div>
              <InfoLabel>Flight Status</InfoLabel>
              <InfoValue>{travel?.selectedFlightId ? 'Selected (Not booked)' : 'None selected'}</InfoValue>
            </div>
          </InfoCard>
        </TripInfo>

        {weather?.current && (
          <WeatherCard>
            {getWeatherIcon(weather.current.condition)}
            <div>
              <strong style={{ marginRight: 8 }}>{weather.current.condition}</strong>
              <span style={{ color: '#6B7280', fontSize: '0.9rem' }}>
                {weather.current.temperature}°C • {weather.current.humidity}% humidity
              </span>
            </div>
          </WeatherCard>
        )}

        <TabsBar role="tablist" aria-label="Travel dashboard sections">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <TabButton
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                $active={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={16} />
                {tab.label}
              </TabButton>
            );
          })}
        </TabsBar>

        {activeTab === 'itinerary' && (
          <ItineraryPanel
            trip={trip}
            travel={travel}
            onUpdated={handleUpdated}
            onPlanRouteFrom={handlePlanRouteFrom}
          />
        )}

        {activeTab === 'flights' && (
          <FlightPanel
            trip={trip}
            travel={travel}
            onUpdated={handleUpdated}
          />
        )}

        {activeTab === 'transport' && (
          <TransportPanel
            trip={trip}
            travel={travel}
            onUpdated={handleUpdated}
            prefillOrigin={routeOriginPrefill}
          />
        )}

        {activeTab === 'food' && (
          <FoodPanel
            trip={trip}
            travel={travel}
            onUpdated={handleUpdated}
          />
        )}

        {activeTab === 'budget' && (
          <BudgetPanel
            trip={trip}
            budget={budget}
            onUpdated={handleUpdated}
          />
        )}

        {activeTab === 'services' && (
          <CapabilitiesPanel capabilities={capabilities} />
        )}
      </Container>
    </TripDetailsContainer>
  );
};

export default TripDetails;
