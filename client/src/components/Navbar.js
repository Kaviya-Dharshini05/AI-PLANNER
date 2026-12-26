import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { useAuth } from '../context/AuthContext';
import {
  LogOut,
  Menu,
  X,
  Settings,
  Compass,
  MapPin,
  Plus
} from 'lucide-react';

const NavbarContainer = styled.nav`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 72px;
  background-color: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid ${props => props.theme.colors.border};
  z-index: 1000;
`;

const NavContent = styled.div`
  max-width: 1360px;
  height: 100%;
  margin: 0 auto;
  padding: 0 1.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
`;

const Logo = styled(Link)`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.25rem;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: ${props => props.theme.colors.text};
  text-decoration: none;

  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: linear-gradient(135deg, ${props => props.theme.colors.primary}, ${props => props.theme.colors.secondary});
  }
`;

const CenterTabs = styled.div`
  display: flex;
  align-items: center;
  height: 100%;
  gap: 0.5rem;

  @media (max-width: 820px) {
    display: ${props => (props.$open ? 'flex' : 'none')};
    position: absolute;
    top: 72px;
    left: 0;
    right: 0;
    height: auto;
    flex-direction: column;
    align-items: stretch;
    background: #ffffff;
    border-bottom: 1px solid ${props => props.theme.colors.border};
    padding: 0.75rem 1.25rem 1rem;
    box-shadow: ${props => props.theme.shadows.lg};
  }
`;

const TabLink = styled(Link)`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  height: 100%;
  padding: 0 1rem;
  font-size: 0.92rem;
  font-weight: 600;
  color: ${props => (props.$active ? props.theme.colors.text : props.theme.colors.textLight)};
  text-decoration: none;

  &:hover {
    color: ${props => props.theme.colors.text};
  }

  &::after {
    content: '';
    position: absolute;
    left: 0.75rem;
    right: 0.75rem;
    bottom: 0;
    height: 3px;
    border-radius: 3px 3px 0 0;
    background-color: ${props => (props.$active ? props.theme.colors.primary : 'transparent')};
    transition: background-color 0.2s ease;
  }

  @media (max-width: 820px) {
    height: auto;
    padding: 0.7rem 0.75rem;
    border-radius: 10px;
    background-color: ${props => (props.$active ? props.theme.colors.lavender : 'transparent')};
    &::after {
      display: none;
    }
  }
`;

const RightArea = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.65rem;
`;

const AuthButton = styled(Link)`
  padding: 0.5rem 1rem;
  border-radius: 999px;
  font-size: 0.86rem;
  font-weight: 600;
  text-decoration: none;
  border: 1px solid ${props => (props.$primary ? 'transparent' : props.theme.colors.border)};
  background-color: ${props => (props.$primary ? props.theme.colors.primary : '#ffffff')};
  color: ${props => (props.$primary ? '#ffffff' : props.theme.colors.text)};

  &:hover {
    background-color: ${props => (props.$primary ? props.theme.colors.primaryDark : props.theme.colors.background)};
    color: ${props => (props.$primary ? '#ffffff' : props.theme.colors.text)};
  }
`;

const AvatarButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.3rem 0.75rem 0.3rem 0.3rem;
  border-radius: 999px;
  background: ${props => props.theme.colors.background};
  border: 1px solid ${props => props.theme.colors.border};
  color: ${props => props.theme.colors.text};
  font-size: 0.86rem;
  font-weight: 600;

  &:hover {
    background: #e6eaf2;
  }
`;

const AvatarCircle = styled.span`
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: linear-gradient(135deg, ${props => props.theme.colors.primary}, #7C3AED);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.82rem;
  font-weight: 700;
`;

const Dropdown = styled.div`
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  min-width: 200px;
  background: #ffffff;
  border: 1px solid ${props => props.theme.colors.border};
  border-radius: 16px;
  box-shadow: ${props => props.theme.shadows.lg};
  padding: 0.4rem;
  display: ${props => (props.$open ? 'flex' : 'none')};
  flex-direction: column;
  z-index: 1001;
`;

const DropdownItem = styled(Link)`
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 0.85rem;
  border-radius: 10px;
  font-size: 0.88rem;
  font-weight: 500;
  color: ${props => props.theme.colors.text};
  background: transparent;
  width: 100%;
  text-align: left;

  &:hover {
    background-color: ${props => props.theme.colors.background};
    color: ${props => props.theme.colors.primary};
  }
`;

const MobileToggle = styled.button`
  display: none;
  background: transparent;
  color: ${props => props.theme.colors.text};
  padding: 0.4rem;
  border-radius: 10px;

  @media (max-width: 820px) {
    display: inline-flex;
  }
`;

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path || (path === '/dashboard' && location.pathname.startsWith('/trip/'));

  const initials = (user?.name || 'T')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <NavbarContainer>
      <NavContent>
        <Logo to="/">
          <span className="dot" />
          TripPlanner AI
        </Logo>

        <CenterTabs $open={mobileOpen}>
          <TabLink to={isAuthenticated ? '/dashboard' : '/'} $active={isActive('/') || isActive('/dashboard')} onClick={() => setMobileOpen(false)}>
            Trips
          </TabLink>
          <TabLink to="/explore" $active={isActive('/explore')} onClick={() => setMobileOpen(false)}>
            <Compass size={15} />
            Explore Activities
          </TabLink>
          <TabLink to="/plan-trip" $active={isActive('/plan-trip')} onClick={() => setMobileOpen(false)}>
            <Plus size={15} />
            Plan Trip
          </TabLink>
        </CenterTabs>

        <RightArea>
          {isAuthenticated ? (
            <>
              <AvatarButton onClick={() => setMenuOpen((v) => !v)} aria-label="Account menu">
                <AvatarCircle>{initials}</AvatarCircle>
                <span>{user?.name?.split(' ')[0] || 'Account'}</span>
              </AvatarButton>
              <Dropdown $open={menuOpen}>
                <DropdownItem to="/dashboard" onClick={() => setMenuOpen(false)}>
                  <MapPin size={16} /> My Trips
                </DropdownItem>
                <DropdownItem to="/explore" onClick={() => setMenuOpen(false)}>
                  <Compass size={16} /> Explore Activities
                </DropdownItem>
                <DropdownItem to="/profile" onClick={() => setMenuOpen(false)}>
                  <Settings size={16} /> Profile &amp; Preferences
                </DropdownItem>
                <DropdownItem as="button" onClick={handleLogout} style={{ color: '#DC2626' }}>
                  <LogOut size={16} /> Logout
                </DropdownItem>
              </Dropdown>
            </>
          ) : (
            <>
              <AuthButton to="/login">Sign in</AuthButton>
              <AuthButton to="/register" $primary>Get Started</AuthButton>
            </>
          )}
          <MobileToggle onClick={() => setMobileOpen((v) => !v)} aria-label="Toggle menu">
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </MobileToggle>
        </RightArea>
      </NavContent>
    </NavbarContainer>
  );
};

export default Navbar;
