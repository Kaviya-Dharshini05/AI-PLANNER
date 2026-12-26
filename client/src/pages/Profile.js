import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FOOD_INTERESTS } from '../constants/travelOptions';
import { 
  User, 
  Mail, 
  Settings, 
  Save,
  MapPin,
  DollarSign,
  Users,
  Utensils,
  Globe
} from 'lucide-react';

const ProfileContainer = styled.div`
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
  margin-bottom: ${props => props.theme.spacing.sm};

  @media (max-width: 768px) {
    font-size: 2rem;
  }
`;

const Subtitle = styled.p`
  color: ${props => props.theme.colors.textLight};
  font-size: 1.1rem;
`;

const ProfileCard = styled(motion.div)`
  background-color: ${props => props.theme.colors.surface};
  border-radius: ${props => props.theme.borderRadius.xl};
  box-shadow: ${props => props.theme.shadows.lg};
  border: 1px solid ${props => props.theme.colors.border};
  overflow: hidden;
`;

const ProfileHeader = styled.div`
  background: linear-gradient(135deg, ${props => props.theme.colors.primary}, ${props => props.theme.colors.secondary});
  color: white;
  padding: ${props => props.theme.spacing.xxl};
  text-align: center;
`;

const Avatar = styled.div`
  width: 120px;
  height: 120px;
  background-color: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto ${props => props.theme.spacing.lg};
  font-size: 3rem;
  border: 4px solid rgba(255, 255, 255, 0.3);
`;

const ProfileName = styled.h2`
  font-size: 1.5rem;
  font-weight: 600;
  margin-bottom: ${props => props.theme.spacing.sm};
`;

const ProfileEmail = styled.p`
  opacity: 0.9;
  font-size: 1rem;
`;

const ProfileContent = styled.div`
  padding: ${props => props.theme.spacing.xxl};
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

const SectionTitle = styled.h3`
  font-size: 1.25rem;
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

  &:disabled {
    background-color: ${props => props.theme.colors.background};
    color: ${props => props.theme.colors.textLight};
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

const Profile = () => {
  const { user, updatePreferences } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [preferences, setPreferences] = useState({
    budget: user?.preferences?.budget || 'mid',
    travelType: user?.preferences?.travelType || 'solo',
    activities: user?.preferences?.activities || [],
    foodPreferences: user?.preferences?.foodPreferences || 'non-vegetarian',
    foodInterests: user?.preferences?.foodInterests || [],
    language: user?.preferences?.language || 'en'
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

  const budgetOptions = [
    { value: 'low', label: 'Budget' },
    { value: 'mid', label: 'Mid-range' },
    { value: 'luxury', label: 'Luxury' }
  ];

  const handlePreferenceChange = (field, value) => {
    setPreferences(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleActivityToggle = (activity) => {
    setPreferences(prev => ({
      ...prev,
      activities: prev.activities.includes(activity)
        ? prev.activities.filter(a => a !== activity)
        : [...prev.activities, activity]
    }));
  };

  const handleFoodInterestToggle = (interestId) => {
    setPreferences(prev => ({
      ...prev,
      foodInterests: prev.foodInterests.includes(interestId)
        ? prev.foodInterests.filter(id => id !== interestId)
        : [...prev.foodInterests, interestId]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    const result = await updatePreferences(preferences);
    setIsLoading(false);

    if (result.success) {
      toast.success('Preferences updated successfully!');
    }
  };

  return (
    <ProfileContainer>
      <Container>
        <Header
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <Title>Profile Settings</Title>
          <Subtitle>Manage your account information and travel preferences</Subtitle>
        </Header>

        <ProfileCard
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <ProfileHeader>
            <Avatar>
              <User size={48} />
            </Avatar>
            <ProfileName>{user?.name}</ProfileName>
            <ProfileEmail>{user?.email}</ProfileEmail>
          </ProfileHeader>

          <ProfileContent>
            <Form onSubmit={handleSubmit}>
              <Section>
                <SectionTitle>
                  <Settings size={24} />
                  Account Information
                </SectionTitle>
                <FormRow>
                  <FormGroup>
                    <Label>
                      <User size={20} />
                      Full Name
                    </Label>
                    <Input
                      type="text"
                      value={user?.name || ''}
                      disabled
                    />
                  </FormGroup>
                  <FormGroup>
                    <Label>
                      <Mail size={20} />
                      Email Address
                    </Label>
                    <Input
                      type="email"
                      value={user?.email || ''}
                      disabled
                    />
                  </FormGroup>
                </FormRow>
              </Section>

              <Section>
                <SectionTitle>
                  <MapPin size={24} />
                  Travel Preferences
                </SectionTitle>
                <FormRow>
                  <FormGroup>
                    <Label>
                      <DollarSign size={20} />
                      Budget Preference
                    </Label>
                    <Select
                      value={preferences.budget}
                      onChange={(e) => handlePreferenceChange('budget', e.target.value)}
                    >
                      {budgetOptions.map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </FormGroup>
                  <FormGroup>
                    <Label>
                      <Users size={20} />
                      Travel Type
                    </Label>
                    <Select
                      value={preferences.travelType}
                      onChange={(e) => handlePreferenceChange('travelType', e.target.value)}
                    >
                      {travelTypes.map(type => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </Select>
                  </FormGroup>
                </FormRow>
              </Section>

              <Section>
                <SectionTitle>
                  <Globe size={24} />
                  Activities
                </SectionTitle>
                <CheckboxGroup>
                  {activities.map(activity => (
                    <CheckboxItem key={activity.value}>
                      <input
                        type="checkbox"
                        checked={preferences.activities.includes(activity.value)}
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
                    value={preferences.foodPreferences}
                    onChange={(e) => handlePreferenceChange('foodPreferences', e.target.value)}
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
                          checked={preferences.foodInterests.includes(item.id)}
                          onChange={() => handleFoodInterestToggle(item.id)}
                        />
                        <span>{item.label}</span>
                      </CheckboxItem>
                    ))}
                  </CheckboxGroup>
                </FormGroup>
              </Section>

              <Button type="submit" disabled={isLoading}>
                <Save size={20} />
                {isLoading ? 'Saving...' : 'Save Preferences'}
              </Button>
            </Form>
          </ProfileContent>
        </ProfileCard>
      </Container>
    </ProfileContainer>
  );
};

export default Profile;
