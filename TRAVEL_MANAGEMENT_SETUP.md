# Advanced Travel Management — Setup & Architecture Guide

This guide documents the external APIs, environment configuration, data-integrity rules, and extension points for the Flights, Public Transportation, Food Discovery, Budget Calculator, and Unified Itinerary modules.

## 1. Environment Variables (`server/.env`)

Copy `server/env.template` to `server/.env` and configure the keys for the providers you want to enable. All secret keys stay strictly on the backend — never expose them in `client/.env`.

| Variable | Purpose | Required? |
| --- | --- | --- |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Existing Supabase database & storage | Yes |
| `JWT_SECRET` | Auth token signing | Yes |
| `GEMINI_API_KEY` | AI itinerary generation & food preference interpretation | Recommended |
| `GEMINI_MODEL` | Override Gemini model (default: `gemini-1.5-pro`) | Optional |
| `FLIGHT_PROVIDER` | Preferred flight provider (`amadeus` or `duffel`) | Optional |
| `AMADEUS_CLIENT_ID`, `AMADEUS_CLIENT_SECRET`, `AMADEUS_ENV` (`test` or `production`) | Amadeus Flight Offers Search & Airport Lookup | One of Amadeus/Duffel |
| `DUFFEL_API_TOKEN` | Duffel Flight Offer Requests | One of Amadeus/Duffel |
| `GOOGLE_MAPS_API_KEY` | Google Maps Platform (`Routes API` + `Places API (New)`) | Recommended |
| `SERPAPI_API_KEY` | Fallback restaurant discovery when `GOOGLE_MAPS_API_KEY` is absent | Optional |
| `WEATHER_API_KEY` | Weather integration | Optional |
| `UNSPLASH_ACCESS_KEY` | Reserved for optional destination imagery | Optional |

## 2. External Provider Details, Quotas & Regional Coverage

### Flights (Amadeus / Duffel)
- **Amadeus Self-Service (`test` / `production`)**: Uses OAuth2 client credentials (`v1/security/oauth2/token`), Flight Offers Search (`v2/shopping/flight-offers`), and Airport/City Search (`v1/reference-data/locations`). Test environment provides cached sandbox data with free monthly quotas; production requires account activation and has pay-per-call pricing.
- **Duffel (`v2`)**: Uses bearer token authentication against `POST /air/offer_requests?return_offers=true`. Returns live airline offers and conditions where airlines participate.
- **Search vs. Booking**: This app strictly separates **search** from **booking**. Selecting an offer adds it to your itinerary and budget as a `live_quote` with `bookingStatus: "not_booked"` and links to an external search. No ticket is purchased unless a dedicated order/booking integration confirms it.

### Public Transportation & Routing (Google Maps Routes API)
- Calls `https://routes.googleapis.com/directions/v2:computeRoutes` with `X-Goog-FieldMask` to minimize billing footprint.
- Queries `TRANSIT`, `WALK`, and `DRIVE` (taxi representation) and ranks:
  1. **Fastest route** (lowest duration)
  2. **Cheapest route** (lowest provider-returned fare — omitted when no fare is returned)
  3. **Most convenient route** (fewest transfers, lowest walking distance)
- **Regional coverage note**: Transit schedules and fares are not available in every country/city. When a region lacks coverage or the route is outside operating hours, the API reports no route rather than inventing schedules or taxi prices.
- **Billing & Quotas**: Enable **Routes API** in Google Cloud Console and set daily request quotas.

### Food & Restaurant Discovery (Gemini + Google Places API New / SerpAPI)
- **Gemini API** converts dietary preferences (`vegetarian`, `vegan`, `halal`, `non-vegetarian`) and food interests (`local-traditional`, `street-food`, `cafes`, `breakfast`, `lunch`, `dinner`, `desserts`, etc.) into up to 6 structured place-search queries.
- **Google Places API (New)** (`places:searchText` and photo media proxy `GET /api/travel/places/photo?name=...`) supplies ratings, reviews, price ranges, opening hours, meal flags, and Google Maps navigation links. The photo proxy keeps `GOOGLE_MAPS_API_KEY` on the server; clients request `{ url }` through the authenticated endpoint.
- **SerpAPI fallback**: Used automatically when `GOOGLE_MAPS_API_KEY` is missing and `SERPAPI_API_KEY` is set.
- **No fabricated facts**: Missing ratings, dish lists, opening hours, or menu prices remain blank/unavailable and are never auto-scheduled as open.

## 3. Data Freshness & Cost Honesty Rules

Every price and data item carries explicit metadata:
- **`live` / `live_quote`**: Returned directly by a configured provider in the current session.
- **`cached`**: Served from the trip's 15-minute server cache (refreshable on demand).
- **`provider_range`**: Midpoint of a provider-published price range (e.g., Google Places).
- **`confirmed`**: Confirmed or booked price.
- **`estimated` / `user_estimate`**: AI itinerary estimate or manual value entered by the traveller.
- **`unavailable`**: Provider did not supply a value — excluded from numeric sums rather than guessed.

## 4. API Endpoints Summary (`/api/travel/*`)

All endpoints require the existing JWT `auth` middleware.

- `GET /api/travel/capabilities` — Configured vs. unconfigured providers and planned roadmap modules.
- `GET /api/travel/airports?keyword=...` — Airport/city IATA autocomplete (Amadeus).
- `GET /api/travel/places/photo?name=...` — Authenticated Google Places photo URL lookup.
- `GET /api/travel/dashboard/:tripId` — Unified payload (trip, budget summary, travel state, capabilities).
- `POST /api/travel/flights/search` — Search live flights (caches for 15 minutes unless `refresh: true`).
- `POST /api/travel/flights/select` / `POST /api/travel/flights/clear` — Select or clear a flight quote (never claims booked).
- `POST /api/travel/routes` — Compute Fastest, Cheapest, and Most Convenient routes.
- `POST /api/travel/routes/select` / `DELETE /api/travel/routes` — Choose or remove a route leg and recalculate.
- `POST /api/travel/restaurants` — Discover restaurants from saved preferences.
- `PUT /api/travel/food-preferences` — Update diet & food interests, refresh restaurants, and recalculate.
- `POST /api/travel/itinerary/restaurant/add` — Add a specific discovered restaurant to a day & meal slot.
- `POST /api/travel/itinerary/activity/add` — Add a custom activity/expense (e.g., hotel check-in, shopping).
- `PUT /api/travel/itinerary/activity/update` — Edit time, title, cost, category, or description.
- `POST /api/travel/itinerary/activity/remove` — Remove an activity, flight, restaurant, or route leg.
- `PUT /api/travel/budget` — Update total budget, currency, manual category expenses, and optionally regenerate recommendations.
- `POST /api/travel/recalculate` — Recompose itinerary and budget (optionally re-linking routes).

## 5. Future-Ready Architecture

`server/services/travel/providerRegistry.js` defines the registry used by `travelService.js`. Currently implemented providers are:
- `flights` (`flightProvider.js`)
- `ground_transport` (`routesProvider.js`)
- `restaurants` (`placesProvider.js`)

Future integrations (hotel reservations, flight/train/bus booking, travel insurance, weather adjustments, currency conversion, multilingual assistant, offline itinerary export, emergency assistance, and local GTFS transit feeds) are registered under `PLANNED` as non-callable entries and displayed transparently in the **Services & API Status** dashboard tab. To add a new provider later:
1. Implement a module exporting `getStatus()` plus domain methods.
2. Call `registerProvider(serviceId, module)` in `travelService.js`.
3. Add routes in `server/routes/travel.js` and a panel in `client/src/components/travel/`.
