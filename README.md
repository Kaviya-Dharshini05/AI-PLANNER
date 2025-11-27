# AI Travel Planner

An intelligent travel planning application that uses AI to create personalized itineraries based on user preferences, budget, and real-time data.

## Features

### Core Features
- **AI-Powered Itinerary Generation**: Create personalized day-by-day travel plans
- **User Preferences Management**: Budget, travel type, activities, and food preferences
- **Real-time Weather Integration**: Weather-based recommendations and adjustments
- **Smart Budget Management**: Budget tracking and optimization
- **Interactive Trip Planning**: Easy-to-use trip creation interface

### Advanced Features
- **Responsive Design**: Beautiful, modern UI that works on all devices
- **Authentication System**: Secure user registration and login
- **Trip Management**: Create, view, edit, and delete trips
- **Weather Integration**: Real-time weather data and recommendations
- **Place Search**: Find attractions, restaurants, and activities
- **Social Sharing**: Share trip itineraries with friends

## Tech Stack

### Frontend
- **React 18**: Modern React with hooks and functional components
- **Styled Components**: CSS-in-JS for component styling
- **Framer Motion**: Smooth animations and transitions
- **React Router**: Client-side routing
- **Axios**: HTTP client for API requests
- **React Hot Toast**: Beautiful toast notifications

### Backend
- **Node.js**: JavaScript runtime
- **Express.js**: Web application framework
- **Supabase**: PostgreSQL database with real-time features
- **Supabase Storage**: Image and file storage
- **JWT**: JSON Web Tokens for authentication
- **Bcrypt**: Password hashing
- **Helmet**: Security middleware
- **CORS**: Cross-origin resource sharing

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- Supabase account and project
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ai-travel-planner
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Environment Setup**
   
   Create a `.env` file in the `server` directory:
   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development
   CLIENT_URL=http://localhost:3000

   # Supabase Configuration
   SUPABASE_URL=your-supabase-project-url
   SUPABASE_ANON_KEY=your-supabase-anon-key
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

   # JWT Secret
   JWT_SECRET=your-super-secret-jwt-key-here

   # Google Gemini API (for AI features)
   GEMINI_API_KEY=your-gemini-api-key-here

   # SerpAPI (for Google Maps data)
   SERPAPI_API_KEY=your-serpapi-api-key-here

   # Weather API (for weather data)
   WEATHER_API_KEY=your-weather-api-key-here
   ```

4. **Set up Supabase Database**
   
   a. Create a new Supabase project at [supabase.com](https://supabase.com)
   
   b. Run the SQL schema in your Supabase SQL editor:
      ```bash
      # Copy the contents of server/database/schema.sql and run it in Supabase
      ```
   
   c. Set up storage bucket and policies:
      ```bash
      cd server
      npm run setup
      ```

5. **Start the development servers**
   ```bash
   npm run dev
   ```

   This will start both the backend server (port 5000) and frontend development server (port 3000).

### API Keys Setup

#### Supabase Setup
1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings > API to get your project URL and keys
3. Add the keys to your `.env` file:
   - `SUPABASE_URL`: Your project URL
   - `SUPABASE_ANON_KEY`: Your anon/public key
   - `SUPABASE_SERVICE_ROLE_KEY`: Your service role key (for admin operations)

#### Google Gemini API
1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create an account and generate an API key
3. Add the key to your `.env` file

#### SerpAPI (Google Maps Data)
1. Visit [SerpAPI](https://serpapi.com/)
2. Create an account and get your API key
3. Add the key to your `.env` file
4. This provides access to Google Maps data including places, reviews, and photos

#### Weather API
1. Sign up at [OpenWeatherMap](https://openweathermap.org/api)
2. Get your API key and add it to your `.env` file

## Project Structure

```
ai-travel-planner/
├── client/                 # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── context/       # React context providers
│   │   └── App.js         # Main App component
│   └── package.json
├── server/                # Node.js backend
│   ├── config/           # Database configuration
│   ├── middleware/       # Express middleware
│   ├── services/         # Supabase service layers
│   ├── routes/          # API routes
│   ├── database/        # SQL schema files
│   ├── scripts/         # Setup and utility scripts
│   ├── index.js         # Server entry point
│   └── package.json
├── package.json          # Root package.json
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/preferences` - Update user preferences

### Trips
- `GET /api/trips` - Get user's trips
- `POST /api/trips` - Create new trip
- `GET /api/trips/:id` - Get specific trip
- `PUT /api/trips/:id` - Update trip
- `DELETE /api/trips/:id` - Delete trip

### Itinerary
- `POST /api/itinerary/generate` - Generate AI itinerary

### Weather
- `GET /api/weather/:city/:country` - Get weather data
- `POST /api/weather/recommendations` - Get weather-based recommendations

### Places
- `GET /api/places/search` - Search for places
- `GET /api/places/:placeId` - Get place details
- `GET /api/places/nearby/restaurants` - Get nearby restaurants

### Images
- `POST /api/images/upload` - Upload single image
- `POST /api/images/upload-multiple` - Upload multiple images
- `DELETE /api/images/:imagePath` - Delete image
- `GET /api/images/url/:imagePath` - Get image URL
- `GET /api/images/list/:folder?` - List images in folder

## Features in Detail

### AI Itinerary Generation
The application uses AI to create personalized itineraries based on:
- Destination and travel dates
- Budget constraints
- Travel type (solo, family, adventure, etc.)
- Preferred activities
- Food preferences
- Weather conditions

### Smart Budget Management
- Budget slider with different ranges (Budget, Mid-range, Luxury)
- Daily budget allocation
- Expense tracking
- Cost optimization suggestions

### Real-time Features
- Weather-based activity recommendations
- Alternative indoor activities for rainy days
- Real-time place availability
- Dynamic itinerary adjustments

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

If you have any questions or need help, please:
1. Check the [Issues](https://github.com/your-repo/issues) page
2. Create a new issue if your problem isn't already reported
3. Contact the development team

## Roadmap

### Phase 1 (Current)
- ✅ Basic trip planning
- ✅ User authentication
- ✅ Itinerary generation
- ✅ Weather integration

### Phase 2 (Upcoming)
- 🔄 AI chatbot assistance
- 🔄 Voice-based queries
- 🔄 Multi-language support
- 🔄 Social sharing features

### Phase 3 (Future)
- 📋 AR/VR previews
- 📋 Personalized recommendations
- 📋 Expense tracker
- 📋 Flight/train booking integration

---

**Happy Traveling! 🌍✈️**
