import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  MapPin, 
  Calendar, 
  DollarSign, 
  Users, 
  Clock,
  ArrowLeft,
  Edit,
  Share2,
  Download,
  Sun,
  Cloud,
  CloudRain,
  Wind,
  Eye,
  Star,
  Navigation
} from 'lucide-react';

const TripDetailsContainer = styled.div`
  min-height: 100vh;
  background-color: ${props => props.theme.colors.background};
  padding: ${props => props.theme.spacing.xl} 0;
`;

const Container = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 ${props => props.theme.spacing.md};
`;

const Header = styled(motion.div)`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.lg};
  margin-bottom: ${props => props.theme.spacing.xxl};

  @media (max-width: 768px) {
    flex-direction: column;
    text-align: center;
  }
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
  transition: all 0.2s ease;

  &:hover {
    background-color: ${props => props.theme.colors.background};
  }
`;

const HeaderContent = styled.div`
  flex: 1;
`;

const Title = styled.h1`
  font-size: 2.5rem;
  font-weight: 700;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.sm};

  @media (max-width: 768px) {
    font-size: 2rem;
  }
`;

const Subtitle = styled.p`
  color: ${props => props.theme.colors.textLight};
  font-size: 1.1rem;
`;

const ActionButtons = styled.div`
  display: flex;
  gap: ${props => props.theme.spacing.sm};

  @media (max-width: 768px) {
    justify-content: center;
  }
`;

const ActionButton = styled.button`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  padding: ${props => props.theme.spacing.sm} ${props => props.theme.spacing.md};
  border-radius: ${props => props.theme.borderRadius.md};
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;

  &.primary {
    background-color: ${props => props.theme.colors.primary};
    color: white;

    &:hover {
      background-color: ${props => props.theme.colors.primaryDark};
    }
  }

  &.secondary {
    background-color: ${props => props.theme.colors.surface};
    color: ${props => props.theme.colors.text};
    border: 1px solid ${props => props.theme.colors.border};

    &:hover {
      background-color: ${props => props.theme.colors.background};
    }
  }
`;

const TripInfo = styled(motion.div)`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: ${props => props.theme.spacing.lg};
  margin-bottom: ${props => props.theme.spacing.xxl};
`;

const InfoCard = styled.div`
  background-color: ${props => props.theme.colors.surface};
  padding: ${props => props.theme.spacing.lg};
  border-radius: ${props => props.theme.borderRadius.lg};
  box-shadow: ${props => props.theme.shadows.md};
  border: 1px solid ${props => props.theme.colors.border};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.md};
`;

const InfoIcon = styled.div`
  width: 50px;
  height: 50px;
  background: linear-gradient(135deg, ${props => props.theme.colors.primary}, ${props => props.theme.colors.secondary});
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
`;

const InfoContent = styled.div`
  flex: 1;
`;

const InfoLabel = styled.div`
  color: ${props => props.theme.colors.textLight};
  font-size: 0.875rem;
  margin-bottom: ${props => props.theme.spacing.xs};
`;

const InfoValue = styled.div`
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  font-size: 1.1rem;
`;

const ItinerarySection = styled.section`
  margin-bottom: ${props => props.theme.spacing.xxl};
`;

const SectionTitle = styled.h2`
  font-size: 1.5rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const DayCard = styled(motion.div)`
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
  padding: ${props => props.theme.spacing.lg};
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const DayTitle = styled.h3`
  font-size: 1.25rem;
  font-weight: 600;
`;

const DayDate = styled.div`
  font-size: 0.875rem;
  opacity: 0.9;
`;

const DayContent = styled.div`
  padding: ${props => props.theme.spacing.lg};
`;

const ActivityList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${props => props.theme.spacing.md};
`;

const ActivityItem = styled.div`
  display: flex;
  gap: ${props => props.theme.spacing.md};
  padding: ${props => props.theme.spacing.md};
  background-color: ${props => props.theme.colors.background};
  border-radius: ${props => props.theme.borderRadius.md};
  border: 1px solid ${props => props.theme.colors.border};
`;

const ActivityTime = styled.div`
  font-weight: 600;
  color: ${props => props.theme.colors.primary};
  min-width: 80px;
  font-size: 0.875rem;
`;

const ActivityContent = styled.div`
  flex: 1;
`;

const ActivityTitle = styled.div`
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.xs};
`;

const ActivityDescription = styled.div`
  color: ${props => props.theme.colors.textLight};
  font-size: 0.875rem;
  margin-bottom: ${props => props.theme.spacing.xs};
`;

const ActivityLocation = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.xs};
  color: ${props => props.theme.colors.textLight};
  font-size: 0.875rem;
`;

const ActivityCost = styled.div`
  font-weight: 600;
  color: ${props => props.theme.colors.success};
  font-size: 0.875rem;
`;

const WeatherCard = styled.div`
  background-color: ${props => props.theme.colors.surface};
  padding: ${props => props.theme.spacing.lg};
  border-radius: ${props => props.theme.borderRadius.lg};
  box-shadow: ${props => props.theme.shadows.md};
  border: 1px solid ${props => props.theme.colors.border};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const WeatherHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  margin-bottom: ${props => props.theme.spacing.md};
`;

const WeatherIcon = styled.div`
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${props => props.theme.colors.primary};
`;

const WeatherInfo = styled.div`
  flex: 1;
`;

const WeatherCondition = styled.div`
  font-weight: 600;
  color: ${props => props.theme.colors.text};
`;

const WeatherTemp = styled.div`
  color: ${props => props.theme.colors.textLight};
  font-size: 0.875rem;
`;

const TripDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [weather, setWeather] = useState(null);

  useEffect(() => {
    fetchTripDetails();
  }, [id]);

  const fetchTripDetails = async () => {
    try {
      const response = await axios.get(`/api/trips/${id}`);
      setTrip(response.data.trip);
      
      // Fetch weather data
      if (response.data.trip.destination) {
        const weatherResponse = await axios.get(
          `/api/weather/${response.data.trip.destination.city}/${response.data.trip.destination.country}`
        );
        setWeather(weatherResponse.data);
      }
    } catch (error) {
      console.error('Error fetching trip details:', error);
      toast.error('Failed to load trip details');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getDuration = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const getWeatherIcon = (condition) => {
    switch (condition?.toLowerCase()) {
      case 'sunny':
        return <Sun size={24} />;
      case 'cloudy':
        return <Cloud size={24} />;
      case 'rainy':
        return <CloudRain size={24} />;
      default:
        return <Sun size={24} />;
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Trip to ${trip.destination.city}, ${trip.destination.country}`,
          text: `Check out my trip itinerary to ${trip.destination.city}!`,
          url: window.location.href
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(window.location.href);
      toast.success('Trip link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <TripDetailsContainer>
        <Container>
          <div style={{ textAlign: 'center', padding: '4rem 0' }}>
            <div>Loading trip details...</div>
          </div>
        </Container>
      </TripDetailsContainer>
    );
  }

  if (!trip) {
    return (
      <TripDetailsContainer>
        <Container>
          <div style={{ textAlign: 'center', padding: '4rem 0' }}>
            <div>Trip not found</div>
          </div>
        </Container>
      </TripDetailsContainer>
    );
  }

  return (
    <TripDetailsContainer>
      <Container>
        <Header
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <BackButton onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={20} />
            Back to Dashboard
          </BackButton>
          
          <HeaderContent>
            <Title>{trip.destination.city}, {trip.destination.country}</Title>
            <Subtitle>
              {formatDate(trip.startDate)} - {formatDate(trip.endDate)} • {getDuration(trip.startDate, trip.endDate)} days
            </Subtitle>
          </HeaderContent>

          <ActionButtons>
            <ActionButton className="secondary" onClick={handleShare}>
              <Share2 size={16} />
              Share
            </ActionButton>
            <ActionButton className="primary">
              <Edit size={16} />
              Edit Trip
            </ActionButton>
          </ActionButtons>
        </Header>

        <TripInfo
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <InfoCard>
            <InfoIcon>
              <DollarSign size={24} />
            </InfoIcon>
            <InfoContent>
              <InfoLabel>Total Budget</InfoLabel>
              <InfoValue>${trip.budget.total.toLocaleString()}</InfoValue>
            </InfoContent>
          </InfoCard>

          <InfoCard>
            <InfoIcon>
              <Users size={24} />
            </InfoIcon>
            <InfoContent>
              <InfoLabel>Travel Type</InfoLabel>
              <InfoValue>{trip.preferences.travelType}</InfoValue>
            </InfoContent>
          </InfoCard>

          <InfoCard>
            <InfoIcon>
              <Clock size={24} />
            </InfoIcon>
            <InfoContent>
              <InfoLabel>Duration</InfoLabel>
              <InfoValue>{getDuration(trip.startDate, trip.endDate)} days</InfoValue>
            </InfoContent>
          </InfoCard>

          <InfoCard>
            <InfoIcon>
              <Star size={24} />
            </InfoIcon>
            <InfoContent>
              <InfoLabel>Status</InfoLabel>
              <InfoValue style={{ textTransform: 'capitalize' }}>{trip.status}</InfoValue>
            </InfoContent>
          </InfoCard>
        </TripInfo>

        {weather && (
          <WeatherCard
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <WeatherHeader>
              <WeatherIcon>
                {getWeatherIcon(weather.current.condition)}
              </WeatherIcon>
              <WeatherInfo>
                <WeatherCondition>{weather.current.condition}</WeatherCondition>
                <WeatherTemp>
                  {weather.current.temperature}°C • {weather.current.humidity}% humidity
                </WeatherTemp>
              </WeatherInfo>
            </WeatherHeader>
          </WeatherCard>
        )}

        <ItinerarySection>
          <SectionTitle>Daily Itinerary</SectionTitle>
          
          {trip.itinerary && trip.itinerary.length > 0 ? (
            trip.itinerary.map((day, index) => (
              <DayCard
                key={index}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.4 + index * 0.1 }}
              >
                <DayHeader>
                  <DayTitle>Day {index + 1}</DayTitle>
                  <DayDate>{formatDate(day.date)}</DayDate>
                </DayHeader>
                <DayContent>
                  <ActivityList>
                    {day.activities.map((activity, activityIndex) => (
                      <ActivityItem key={activityIndex}>
                        <ActivityTime>{activity.time}</ActivityTime>
                        <ActivityContent>
                          <ActivityTitle>{activity.activity}</ActivityTitle>
                          <ActivityDescription>{activity.description}</ActivityDescription>
                          <ActivityLocation>
                            <MapPin size={14} />
                            {activity.location.name}
                          </ActivityLocation>
                        </ActivityContent>
                        <ActivityCost>${activity.cost}</ActivityCost>
                      </ActivityItem>
                    ))}
                  </ActivityList>
                </DayContent>
              </DayCard>
            ))
          ) : (
            <div style={{ textAlign: 'center', padding: '2rem', color: '#6B7280' }}>
              No itinerary available yet. Please generate your itinerary.
            </div>
          )}
        </ItinerarySection>
      </Container>
    </TripDetailsContainer>
  );
};

export default TripDetails;
