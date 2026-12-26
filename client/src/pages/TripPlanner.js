import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import toast from 'react-hot-toast';
import { FOOD_INTERESTS, TRAVEL_CLASSES } from '../constants/travelOptions';
import {
  MapPin,
  Calendar,
  DollarSign,
  Users,
  Plane,
  ArrowRight,
  Utensils
} from 'lucide-react';

const PlannerContainer = styled.div`
  min-height: 100vh;
  background-color: ${props => props.theme.colors.background};
  padding: ${props => props.theme.spacing.xl} 0;
`;

const Container = styled.div`
  max-width: 800px;
  margin: 0 auto;
  padding: 0 ${props => props.theme.spacing.md};
`;

const Header = styled(motion.div)`
  text-align: center;
  margin-bottom: ${props => props.theme.spacing.xxl};
`;

const Title = styled.h1`
  font-size: 2.5rem;
  font-weight: 700;
  color: ${props => props.theme.colors.text};
  margin-bottom: ${props => props.theme.spacing.md};

  @media (max-width: 768px) {
    font-size: 2rem;
  }
`;

const Subtitle = styled.p`
  font-size: 1.1rem;
  color: ${props => props.theme.colors.textLight};
  max-width: 600px;
  margin: 0 auto;
`;

const FormCard = styled(motion.div)`
  background-color: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.borderRadius.xl};
  box-shadow: ${props => props.theme.shadows.lg};
  padding: ${props => props.theme.spacing.xxl};
  border: 1px solid ${props => props.theme.colors.border};
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: ${props => props.theme.spacing.xl};
`;

const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${props => props.theme.spacing.lg};
`;

const SectionTitle = styled.h2`
  font-size: 1.5rem;
  font-weight: 600;
  color: ${props => props.theme.colors.text};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
`;

const FormRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${props => props.theme.spacing.lg};

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${props => props.theme.spacing.sm};
`;

const Label = styled.label`
  font-weight: 500;
  color: ${props => props.theme.colors.text};
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.xs};
`;

const Input = styled.input`
  padding: ${props => props.theme.spacing.md};
  border: 2px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 1rem;
  transition: border-color 0.2s ease;

  &:focus {
    border-color: ${props => props.theme.colors.primary};
    outline: none;
  }
`;

const Select = styled.select`
  padding: ${props => props.theme.spacing.md};
  border: 2px solid ${props => props.theme.colors.border};
  border-radius: ${props => props.theme.borderRadius.md};
  font-size: 1rem;
  background-color: white;
  cursor: pointer;
  transition: border-color 0.2s ease;

  &:focus {
    border-color: ${props => props.theme.colors.primary};
    outline: none;
  }
`;

const CheckboxGroup = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: ${props => props.theme.spacing.sm};
`;

const CheckboxItem = styled.label`
  display: flex;
  align-items: center;
  gap: ${props => props.theme.spacing.sm};
  cursor: pointer;
  padding: ${props => props.theme.spacing.sm};
  border-radius: ${props => props.theme.borderRadius.md};
  transition: background-color 0.2s ease;

  &:hover {
    background-color: ${props => props.theme.colors.background};
  }

  input[type="checkbox"] {
    width: 18px;
    height: 18px;
    accent-color: ${props => props.theme.colors.primary};
  }
`;

const BudgetSlider = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${props => props.theme.spacing.sm};
`;

const SliderContainer = styled.div`
  position: relative;
  height: 6px;
  background-color: ${props => props.theme.colors.border};
  border-radius: 3px;
  margin: ${props => props.theme.spacing.md} 0;
`;

const SliderTrack = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  background: linear-gradient(90deg, ${props => props.theme.colors.primary}, ${props => props.theme.colors.secondary});
  border-radius: 3px;
  width: ${props => props.percentage}%;
`;

const SliderInput = styled.input`
  position: absolute;
  top: -8px;
  left: 0;
  width: 100%;
  height: 22px;
  background: transparent;
  cursor: pointer;
  appearance: none;

  &::-webkit-slider-thumb {
    appearance: none;
    width: 22px;
    height: 22px;
    background-color: ${props => props.theme.colors.primary};
    border-radius: 50%;
    cursor: pointer;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  }

  &::-moz-range-thumb {
    width: 22px;
    height: 22px;
    background-color: ${props => props.theme.colors.primary};
    border-radius: 50%;
    cursor: pointer;
    border: none;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
  }
`;

const BudgetDisplay = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: ${props => props.theme.spacing.sm};
`;

const BudgetValue = styled.span`
  font-weight: 600;
  color: ${props => props.theme.colors.primary};
  font-size: 1.1rem;
`;

const BudgetLabels = styled.div`
  display: flex;
  justify-content: space-between;
  font-size: 0.875rem;
  color: ${props => props.theme.colors.textLight};
`;

const Button = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${props => props.theme.spacing.sm};
  padding: ${props => props.theme.spacing.lg} ${props => props.theme.spacing.xl};
  background-color: ${props => props.theme.colors.primary};
  color: white;
  border: none;
  border-radius: ${props => props.theme.borderRadius.lg};
  font-size: 1.1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  margin-top: ${props => props.theme.spacing.lg};

  &:hover:not(:disabled) {
    background-color: ${props => props.theme.colors.primaryDark};
    transform: translateY(-2px);
    box-shadow: ${props => props.theme.shadows.lg};
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

const TripPlanner = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    origin: {
      city: '',
      airportCode: ''
    },
    destination: {
      city: '',
      country: ''
    },
    startDate: '',
    endDate: '',
    budget: {
      total: 2000,
      currency: 'USD'
    },
    travelers: 1,
    tripType: 'round_trip',
    travelClass: 'ECONOMY',
    travelType: user?.preferences?.travelType || 'solo',
    activities: user?.preferences?.activities || [],
    foodPreferences: user?.preferences?.foodPreferences || 'non-vegetarian',
    foodInterests: user?.preferences?.foodInterests || []
  });

  const travelTypes = [
    { value: 'solo', label: 'Solo Travel' },
    { value: 'family', label: 'Family Trip' },
    { value: 'adventure', label: 'Adventure' },
    { value: 'honeymoon', label: 'Honeymoon' },
    { value: 'culture', label: 'Cultural' },
    { value: 'food', label: 'Food & Dining' },
    { value: 'shopping', label: 'Shopping' }
  ];

  const activities = [
    { value: 'sightseeing', label: 'Sightseeing' },
    { value: 'trekking', label: 'Trekking' },
    { value: 'beaches', label: 'Beaches' },
    { value: 'nightlife', label: 'Nightlife' },
    { value: 'museums', label: 'Museums' },
    { value: 'shopping', label: 'Shopping' },
    { value: 'food', label: 'Food Tours' },
    { value: 'adventure', label: 'Adventure Sports' }
  ];

  const foodPreferences = [
    { value: 'vegetarian', label: 'Vegetarian' },
    { value: 'non-vegetarian', label: 'Non-Vegetarian' },
    { value: 'vegan', label: 'Vegan' },
    { value: 'halal', label: 'Halal' }
  ];

  const budgetRanges = {
    low: { min: 500, max: 1500, label: 'Budget' },
    mid: { min: 1500, max: 5000, label: 'Mid-range' },
    luxury: { min: 5000, max: 20000, label: 'Luxury' }
  };

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const handleActivityToggle = (activity) => {
    setFormData(prev => ({
      ...prev,
      activities: prev.activities.includes(activity)
        ? prev.activities.filter(a => a !== activity)
        : [...prev.activities, activity]
    }));
  };

  const handleFoodInterestToggle = (interestId) => {
    setFormData(prev => ({
      ...prev,
      foodInterests: prev.foodInterests.includes(interestId)
        ? prev.foodInterests.filter(id => id !== interestId)
        : [...prev.foodInterests, interestId]
    }));
  };

  const handleBudgetChange = (value) => {
    setFormData(prev => ({
      ...prev,
      budget: {
        ...prev.budget,
        total: parseInt(value)
      }
    }));
  };

  const getBudgetRange = (budget) => {
    if (budget <= 1500) return 'low';
    if (budget <= 5000) return 'mid';
    return 'luxury';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await axios.post('/api/itinerary/generate', {
        origin: (formData.origin.city || formData.origin.airportCode) ? formData.origin : undefined,
        destination: formData.destination,
        startDate: formData.startDate,
        endDate: formData.endDate,
        budget: formData.budget,
        tripType: formData.tripType,
        travelClass: formData.travelClass,
        preferences: {
          travelType: formData.travelType,
          activities: formData.activities,
          foodPreferences: formData.foodPreferences,
          foodInterests: formData.foodInterests
        },
        travelers: formData.travelers
      });

      toast.success('Itinerary generated successfully!');
      navigate(`/trip/${response.data.trip._id}`);
    } catch (error) {
      console.error('Error generating itinerary:', error);
      toast.error('Failed to generate itinerary. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const budgetRange = getBudgetRange(formData.budget.total);
  const budgetPercentage = ((formData.budget.total - budgetRanges[budgetRange].min) / 
    (budgetRanges[budgetRange].max - budgetRanges[budgetRange].min)) * 100;

  return (
    <PlannerContainer>
      <Container>
        <Header
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <Title>Plan Your Perfect Trip</Title>
          <Subtitle>
            Tell us about your dream destination and preferences, and our AI will create a personalized itinerary just for you.
          </Subtitle>
        </Header>

        <FormCard
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <Form onSubmit={handleSubmit}>
            <Section>
              <SectionTitle>
                <MapPin size={24} />
                Destination
              </SectionTitle>
              <FormRow>
                <FormGroup>
                  <Label>City</Label>
                  <Input
                    type="text"
                    placeholder="e.g., Paris"
                    value={formData.destination.city}
                    onChange={(e) => handleInputChange('destination.city', e.target.value)}
                    required
                  />
                </FormGroup>
                <FormGroup>
                  <Label>Country</Label>
                  <Input
                    type="text"
                    placeholder="e.g., France"
                    value={formData.destination.country}
                    onChange={(e) => handleInputChange('destination.country', e.target.value)}
                    required
                  />
                </FormGroup>
              </FormRow>
              <FormRow>
                <FormGroup>
                  <Label>Departure City (optional, for flights)</Label>
                  <Input
                    type="text"
                    placeholder="e.g., New Delhi"
                    value={formData.origin.city}
                    onChange={(e) => handleInputChange('origin.city', e.target.value)}
                  />
                </FormGroup>
                <FormGroup>
                  <Label>Departure Airport IATA (optional)</Label>
                  <Input
                    type="text"
                    maxLength={3}
                    placeholder="e.g., DEL"
                    value={formData.origin.airportCode}
                    onChange={(e) => handleInputChange('origin.airportCode', e.target.value.toUpperCase())}
                  />
                </FormGroup>
              </FormRow>
            </Section>

            <Section>
              <SectionTitle>
                <Calendar size={24} />
                Travel Dates
              </SectionTitle>
              <FormRow>
                <FormGroup>
                  <Label>Start Date</Label>
                  <Input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => handleInputChange('startDate', e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                </FormGroup>
                <FormGroup>
                  <Label>End Date</Label>
                  <Input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => handleInputChange('endDate', e.target.value)}
                    min={formData.startDate || new Date().toISOString().split('T')[0]}
                    required
                  />
                </FormGroup>
              </FormRow>
            </Section>

            <Section>
              <SectionTitle>
                <DollarSign size={24} />
                Budget
              </SectionTitle>
              <BudgetSlider>
                <BudgetLabels>
                  <span>Budget</span>
                  <span>Mid-range</span>
                  <span>Luxury</span>
                </BudgetLabels>
                <SliderContainer>
                  <SliderTrack percentage={budgetPercentage} />
                  <SliderInput
                    type="range"
                    min="500"
                    max="20000"
                    step="100"
                    value={formData.budget.total}
                    onChange={(e) => handleBudgetChange(e.target.value)}
                  />
                </SliderContainer>
                <BudgetDisplay>
                  <BudgetValue>{formData.budget.currency} {formData.budget.total.toLocaleString()}</BudgetValue>
                  <span>{budgetRanges[budgetRange].label}</span>
                </BudgetDisplay>
                <FormGroup style={{ maxWidth: 180, marginTop: '0.5rem' }}>
                  <Label>Currency (ISO code)</Label>
                  <Input
                    type="text"
                    maxLength={3}
                    value={formData.budget.currency}
                    onChange={(e) => handleInputChange('budget.currency', e.target.value.toUpperCase())}
                  />
                </FormGroup>
              </BudgetSlider>
            </Section>

            <Section>
              <SectionTitle>
                <Users size={24} />
                Travel Details
              </SectionTitle>
              <FormRow>
                <FormGroup>
                  <Label>Number of Travelers</Label>
                  <Input
                    type="number"
                    min="1"
                    max="20"
                    value={formData.travelers}
                    onChange={(e) => handleInputChange('travelers', parseInt(e.target.value))}
                    required
                  />
                </FormGroup>
                <FormGroup>
                  <Label>Travel Type</Label>
                  <Select
                    value={formData.travelType}
                    onChange={(e) => handleInputChange('travelType', e.target.value)}
                  >
                    {travelTypes.map(type => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </Select>
                </FormGroup>
              </FormRow>
              <FormRow>
                <FormGroup>
                  <Label>Flight Trip Type</Label>
                  <Select
                    value={formData.tripType}
                    onChange={(e) => handleInputChange('tripType', e.target.value)}
                  >
                    <option value="round_trip">Round-trip</option>
                    <option value="one_way">One-way</option>
                  </Select>
                </FormGroup>
                <FormGroup>
                  <Label>Preferred Cabin Class</Label>
                  <Select
                    value={formData.travelClass}
                    onChange={(e) => handleInputChange('travelClass', e.target.value)}
                  >
                    {TRAVEL_CLASSES.map(c => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </Select>
                </FormGroup>
              </FormRow>
            </Section>

            <Section>
              <SectionTitle>
                <Plane size={24} />
                Activities
              </SectionTitle>
              <CheckboxGroup>
                {activities.map(activity => (
                  <CheckboxItem key={activity.value}>
                    <input
                      type="checkbox"
                      checked={formData.activities.includes(activity.value)}
                      onChange={() => handleActivityToggle(activity.value)}
                    />
                    <span>{activity.label}</span>
                  </CheckboxItem>
                ))}
              </CheckboxGroup>
            </Section>

            <Section>
              <SectionTitle>
                <Utensils size={24} />
                Food Preferences
              </SectionTitle>
              <FormGroup>
                <Label>Dietary Preference</Label>
                <Select
                  value={formData.foodPreferences}
                  onChange={(e) => handleInputChange('foodPreferences', e.target.value)}
                >
                  {foodPreferences.map(pref => (
                    <option key={pref.value} value={pref.value}>
                      {pref.label}
                    </option>
                  ))}
                </Select>
              </FormGroup>
              <FormGroup>
                <Label>Food & Meal Interests</Label>
                <CheckboxGroup>
                  {FOOD_INTERESTS.map(item => (
                    <CheckboxItem key={item.id}>
                      <input
                        type="checkbox"
                        checked={formData.foodInterests.includes(item.id)}
                        onChange={() => handleFoodInterestToggle(item.id)}
                      />
                      <span>{item.label}</span>
                    </CheckboxItem>
                  ))}
                </CheckboxGroup>
              </FormGroup>
            </Section>

            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Generating Itinerary...' : 'Generate My Itinerary'}
              <ArrowRight size={20} />
            </Button>
          </Form>
        </FormCard>
      </Container>
    </PlannerContainer>
  );
};

export default TripPlanner;
