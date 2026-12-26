import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import styled, { ThemeProvider, createGlobalStyle } from 'styled-components';

// Components
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import TripPlanner from './pages/TripPlanner';
import TripDetails from './pages/TripDetails';
import Profile from './pages/Profile';
import ExploreActivities from './pages/ExploreActivities';

// Context
import { AuthProvider } from './context/AuthContext';

// Theme — airy bento palette inspired by modern travel dashboards
const theme = {
  colors: {
    primary: '#4361EE',
    primaryDark: '#324EDB',
    secondary: '#10B981',
    accent: '#F59E0B',
    background: '#EEF1F7',
    surface: '#FFFFFF',
    text: '#111827',
    textLight: '#6B7280',
    border: '#E6EAF2',
    lavender: '#EEF2FF',
    lavenderText: '#4338CA',
    mint: '#DCFCE7',
    mintText: '#15803D',
    error: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B'
  },
  shadows: {
    sm: '0 2px 6px rgba(15, 23, 42, 0.04)',
    md: '0 6px 20px rgba(15, 23, 42, 0.055)',
    lg: '0 12px 32px rgba(15, 23, 42, 0.08)',
    xl: '0 20px 44px rgba(15, 23, 42, 0.11)'
  },
  borderRadius: {
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1.1rem',
    xl: '1.4rem'
  },
  spacing: {
    xs: '0.25rem',
    sm: '0.5rem',
    md: '1rem',
    lg: '1.5rem',
    xl: '2rem',
    xxl: '3rem'
  }
};

const GlobalStyle = createGlobalStyle`
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
      'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
      sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    background-color: ${props => props.theme.colors.background};
    color: ${props => props.theme.colors.text};
    line-height: 1.6;
  }

  code {
    font-family: source-code-pro, Menlo, Monaco, Consolas, 'Courier New',
      monospace;
  }

  a {
    color: ${props => props.theme.colors.primary};
    text-decoration: none;
    transition: color 0.2s ease;

    &:hover {
      color: ${props => props.theme.colors.primaryDark};
    }
  }

  button {
    cursor: pointer;
    border: none;
    outline: none;
    font-family: inherit;
    transition: all 0.2s ease;
  }

  input, textarea, select {
    font-family: inherit;
    outline: none;
  }

  .container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 ${props => props.theme.spacing.md};
  }

  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: ${props => props.theme.spacing.sm} ${props => props.theme.spacing.md};
    border-radius: ${props => props.theme.borderRadius.md};
    font-weight: 500;
    text-decoration: none;
    transition: all 0.2s ease;
    cursor: pointer;
    border: none;
    font-size: 0.875rem;

    &:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    &.btn-primary {
      background-color: ${props => props.theme.colors.primary};
      color: white;

      &:hover:not(:disabled) {
        background-color: ${props => props.theme.colors.primaryDark};
        transform: translateY(-1px);
        box-shadow: ${props => props.theme.shadows.md};
      }
    }

    &.btn-secondary {
      background-color: ${props => props.theme.colors.secondary};
      color: white;

      &:hover:not(:disabled) {
        background-color: #059669;
        transform: translateY(-1px);
        box-shadow: ${props => props.theme.shadows.md};
      }
    }

    &.btn-outline {
      background-color: transparent;
      color: ${props => props.theme.colors.primary};
      border: 2px solid ${props => props.theme.colors.primary};

      &:hover:not(:disabled) {
        background-color: ${props => props.theme.colors.primary};
        color: white;
      }
    }

    &.btn-ghost {
      background-color: transparent;
      color: ${props => props.theme.colors.text};

      &:hover:not(:disabled) {
        background-color: ${props => props.theme.colors.border};
      }
    }
  }

  .card {
    background-color: ${props => props.theme.colors.surface};
    border-radius: ${props => props.theme.borderRadius.lg};
    box-shadow: ${props => props.theme.shadows.md};
    padding: ${props => props.theme.spacing.lg};
    border: 1px solid ${props => props.theme.colors.border};
  }

  .form-group {
    margin-bottom: ${props => props.theme.spacing.md};

    label {
      display: block;
      margin-bottom: ${props => props.theme.spacing.xs};
      font-weight: 500;
      color: ${props => props.theme.colors.text};
    }

    input, textarea, select {
      width: 100%;
      padding: ${props => props.theme.spacing.sm};
      border: 2px solid ${props => props.theme.colors.border};
      border-radius: ${props => props.theme.borderRadius.md};
      font-size: 0.875rem;
      transition: border-color 0.2s ease;

      &:focus {
        border-color: ${props => props.theme.colors.primary};
      }

      &.error {
        border-color: ${props => props.theme.colors.error};
      }
    }

    .error-message {
      color: ${props => props.theme.colors.error};
      font-size: 0.75rem;
      margin-top: ${props => props.theme.spacing.xs};
    }
  }
`;

const AppContainer = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
`;

const MainContent = styled.main`
  flex: 1;
  padding-top: 72px; /* Account for fixed navbar */
`;

function App() {
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <AuthProvider>
        <Router>
          <AppContainer>
            <Navbar />
            <MainContent>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/explore" element={<ExploreActivities />} />
                <Route path="/plan-trip" element={<TripPlanner />} />
                <Route path="/trip/:id" element={<TripDetails />} />
                <Route path="/trip/:id/edit" element={<TripDetails />} />
                <Route path="/profile" element={<Profile />} />
              </Routes>
            </MainContent>
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: '#363636',
                  color: '#fff',
                },
                success: {
                  duration: 3000,
                  iconTheme: {
                    primary: '#10B981',
                    secondary: '#fff',
                  },
                },
                error: {
                  duration: 5000,
                  iconTheme: {
                    primary: '#EF4444',
                    secondary: '#fff',
                  },
                },
              }}
            />
          </AppContainer>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
