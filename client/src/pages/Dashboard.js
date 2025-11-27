import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { 
  MapPin, 
  Calendar, 
  DollarSign, 
  Users, 
  Plane,
  Plus,
  Eye,
  Edit,
  Trash2,
  TrendingUp,
  Clock,
  Star
} from 'lucide-react';

const DashboardContainer = styled.div`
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
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${props => props.theme.spacing.xxl};

  @media (max-width: 768px) {
    flex-direction: column;
    gap: ${props => props.theme.spacing.lg};
    text-align: center;
  }
`;

const Title = styled.h1`
  font-size: 2.5rem;
  font-weight: 700;
  color: ${props => props.theme.colors.text};

  @media (max-width: 768px) {
    font-size: 2rem;
  }
`;

const CreateButton = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  padding: ${props => props.theme.spacing.md} ${props => props.theme.spacing.lg};
  background-color: ${props => props.theme.colors.primary};
  color: white;
  text-decoration: none;
  border-radius: ${props => props.theme.borderRadius.lg};
  font-weight: 600;
  transition: all 0.3s ease;

  &:hover {
    background-color: ${props => props.theme.colors.primaryDark};
    transform: translateY(-2px);
    box-shadow: ${props => props.theme.shadows.lg};
  }
`;

const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: ${props => props.theme.spacing.lg};
  margin-bottom: ${props => props.theme.spacing.xxl};
`;

const StatCard = styled(motion.div)`
  background-color: ${props => props.theme.colors.surface};
  padding: ${props => props.theme.spacing.lg};
  border-radius: ${props => props.theme.borderRadius.lg};
  box-shadow: ${props => props.theme.shadows.md};
  border: 1px solid ${props => props.theme.colors.border};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.md};
`;

const StatIcon = styled.div`
  width: 60px;
  height: 60px;
  background: linear-gradient(135deg, ${props => props.theme.colors.primary}, ${props => props.theme.colors.secondary});
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
`;

const StatContent = styled.div`
  flex: 1;
`;

const StatNumber = styled.div`
  font-size: 2rem;
  font-weight: 700;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.xs};
`;

const StatLabel = styled.div`
  color: ${props => props.theme.colors.textLight};
  font-weight: 500;
`;

const TripsSection = styled.section`
  margin-bottom: ${props => props.theme.spacing.xxl};
`;

const SectionTitle = styled.h2`
  font-size: 1.5rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const TripsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: ${props => props.theme.spacing.lg};
`;

const TripCard = styled(motion.div)`
  background-color: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.borderRadius.lg};
  box-shadow: ${props => props.theme.shadows.md};
  border: 1px solid ${props => props.theme.colors.border};
  overflow: hidden;
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-5px);
    box-shadow: ${props => props.theme.shadows.xl};
  }
`;

const TripImage = styled.div`
  height: 200px;
  background: linear-gradient(135deg, ${props => props.theme.colors.primary}, ${props => props.theme.colors.secondary});
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 3rem;
`;

const TripContent = styled.div`
  padding: ${props => props.theme.spacing.lg};
`;

const TripTitle = styled.h3`
  font-size: 1.25rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.sm};
`;

const TripDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${props => props.theme.spacing.sm};
  margin-bottom: ${props => props.theme.spacing.lg};
`;

const TripDetail = styled.div`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  color: ${props => props.theme.colors.textLight};
  font-size: 0.875rem;
`;

const TripStatus = styled.div`
  display: inline-flex;
  align-items: center;
  gap: ${props => props.theme.spacing.xs};
  padding: ${props => props.theme.spacing.xs} ${props => props.theme.spacing.sm};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;

  &.planning {
    background-color: ${props => props.theme.colors.warning}20;
    color: ${props => props.theme.colors.warning};
  }

  &.confirmed {
    background-color: ${props => props.theme.colors.success}20;
    color: ${props => props.theme.colors.success};
  }

  &.ongoing {
    background-color: ${props => props.theme.colors.primary}20;
    color: ${props => props.theme.colors.primary};
  }

  &.completed {
    background-color: ${props => props.theme.colors.textLight}20;
    color: ${props => props.theme.colors.textLight};
  }
`;

const TripActions = styled.div`
  display: flex;
  gap: ${props => props.theme.spacing.sm};
`;

const ActionButton = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.xs};
  padding: ${props => props.theme.spacing.sm} ${props => props.theme.spacing.md};
  border-radius: ${props => props.theme.borderRadius.md};
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  transition: all 0.2s ease;

  &.primary {
    background-color: ${props => props.theme.colors.primary};
    color: white;

    &:hover {
      background-color: ${props => props.theme.colors.primaryDark};
    }
  }

  &.secondary {
    background-color: ${props => props.theme.colors.background};
    color: ${props => props.theme.colors.text};

    &:hover {
      background-color: ${props => props.theme.colors.border};
    }
  }
`;

const EmptyState = styled(motion.div)`
  text-align: center;
  padding: ${props => props.theme.spacing.xxl};
  color: ${props => props.theme.colors.textLight};
`;

const EmptyIcon = styled.div`
  font-size: 4rem;
  margin-bottom: ${props => props.theme.spacing.lg};
  opacity: 0.5;
`;

const EmptyTitle = styled.h3`
  font-size: 1.5rem;
  font-weight: 600;
  margin-bottom: ${props => props.theme.spacing.md};
  color: ${props => props.theme.colors.text};
`;

const EmptyDescription = styled.p`
  margin-bottom: ${props => props.theme.spacing.lg};
  max-width: 400px;
  margin-left: auto;
  margin-right: auto;
`;

const Dashboard = () => {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalTrips: 0,
    totalSpent: 0,
    upcomingTrips: 0,
    completedTrips: 0
  });

  useEffect(() => {
    fetchTrips();
  }, []);

  const fetchTrips = async () => {
    try {
      const response = await axios.get('/api/trips');
      setTrips(response.data.trips);
      
      // Calculate stats
      const totalTrips = response.data.trips.length;
      const totalSpent = response.data.trips.reduce((sum, trip) => sum + (trip.totalCost || 0), 0);
      const upcomingTrips = response.data.trips.filter(trip => 
        new Date(trip.startDate) > new Date() && trip.status !== 'completed'
      ).length;
      const completedTrips = response.data.trips.filter(trip => trip.status === 'completed').length;

      setStats({
        totalTrips,
        totalSpent,
        upcomingTrips,
        completedTrips
      });
    } catch (error) {
      console.error('Error fetching trips:', error);
      toast.error('Failed to load trips');
    } finally {
      setLoading(false);
    }
  };

  const deleteTrip = async (tripId) => {
    if (!window.confirm('Are you sure you want to delete this trip?')) return;

    try {
      await axios.delete(`/api/trips/${tripId}`);
      setTrips(trips.filter(trip => trip._id !== tripId));
      toast.success('Trip deleted successfully');
      fetchTrips(); // Refresh stats
    } catch (error) {
      console.error('Error deleting trip:', error);
      toast.error('Failed to delete trip');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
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

  if (loading) {
    return (
      <DashboardContainer>
        <Container>
          <div style={{ textAlign: 'center', padding: '4rem 0' }}>
            <div>Loading your trips...</div>
          </div>
        </Container>
      </DashboardContainer>
    );
  }

  return (
    <DashboardContainer>
      <Container>
        <Header
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div>
            <Title>Welcome back, {user?.name}!</Title>
            <p style={{ color: '#6B7280', marginTop: '0.5rem' }}>
              Manage your travel plans and discover new destinations
            </p>
          </div>
          <CreateButton to="/plan-trip">
            <Plus size={20} />
            Plan New Trip
          </CreateButton>
        </Header>

        <StatsGrid>
          <StatCard
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
          >
            <StatIcon>
              <Plane size={24} />
            </StatIcon>
            <StatContent>
              <StatNumber>{stats.totalTrips}</StatNumber>
              <StatLabel>Total Trips</StatLabel>
            </StatContent>
          </StatCard>

          <StatCard
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <StatIcon>
              <DollarSign size={24} />
            </StatIcon>
            <StatContent>
              <StatNumber>${stats.totalSpent.toLocaleString()}</StatNumber>
              <StatLabel>Total Spent</StatLabel>
            </StatContent>
          </StatCard>

          <StatCard
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <StatIcon>
              <Calendar size={24} />
            </StatIcon>
            <StatContent>
              <StatNumber>{stats.upcomingTrips}</StatNumber>
              <StatLabel>Upcoming Trips</StatLabel>
            </StatContent>
          </StatCard>

          <StatCard
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            <StatIcon>
              <Star size={24} />
            </StatIcon>
            <StatContent>
              <StatNumber>{stats.completedTrips}</StatNumber>
              <StatLabel>Completed Trips</StatLabel>
            </StatContent>
          </StatCard>
        </StatsGrid>

        <TripsSection>
          <SectionTitle>Your Trips</SectionTitle>
          
          {trips.length === 0 ? (
            <EmptyState
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <EmptyIcon>
                <Plane size={64} />
              </EmptyIcon>
              <EmptyTitle>No trips yet</EmptyTitle>
              <EmptyDescription>
                Start planning your first adventure! Create a personalized itinerary with our AI-powered travel planner.
              </EmptyDescription>
              <CreateButton to="/plan-trip">
                <Plus size={20} />
                Plan Your First Trip
              </CreateButton>
            </EmptyState>
          ) : (
            <TripsGrid>
              {trips.map((trip, index) => (
                <TripCard
                  key={trip._id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: index * 0.1 }}
                >
                  <TripImage>
                    <MapPin size={48} />
                  </TripImage>
                  <TripContent>
                    <TripTitle>
                      {trip.destination.city}, {trip.destination.country}
                    </TripTitle>
                    
                    <TripDetails>
                      <TripDetail>
                        <Calendar size={16} />
                        {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                      </TripDetail>
                      <TripDetail>
                        <Clock size={16} />
                        {getDuration(trip.startDate, trip.endDate)} days
                      </TripDetail>
                      <TripDetail>
                        <DollarSign size={16} />
                        ${trip.budget.total.toLocaleString()} budget
                      </TripDetail>
                      <TripDetail>
                        <Users size={16} />
                        {trip.preferences.travelType} trip
                      </TripDetail>
                    </TripDetails>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <TripStatus className={trip.status}>
                        {trip.status}
                      </TripStatus>
                    </div>

                    <TripActions>
                      <ActionButton to={`/trip/${trip._id}`} className="primary">
                        <Eye size={16} />
                        View
                      </ActionButton>
                      <ActionButton to={`/trip/${trip._id}/edit`} className="secondary">
                        <Edit size={16} />
                        Edit
                      </ActionButton>
                      <ActionButton 
                        as="button" 
                        onClick={() => deleteTrip(trip._id)}
                        className="secondary"
                        style={{ color: '#EF4444' }}
                      >
                        <Trash2 size={16} />
                        Delete
                      </ActionButton>
                    </TripActions>
                  </TripContent>
                </TripCard>
              ))}
            </TripsGrid>
          )}
        </TripsSection>
      </Container>
    </DashboardContainer>
  );
};

export default Dashboard;
