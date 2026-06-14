# ApexBroker | Real-Time Client Stock Trading & Portfolio Dashboard

ApexBroker is a production-quality, high-frequency simulated stock trading client dashboard designed from scratch. It features real-time WebSocket streaming, isolated per-user subscriptions, live trend charts, dynamic portfolio allocation calculations, and a high-performance backend simulating market fluctuations with a **Bounded Random Walk** algorithm.

---

## 🏗️ System Architecture

The project utilizes a decoupled Full-Stack Architecture leveraging a robust MVC layout on the backend and a reactive single-page app architecture on the frontend.

```
+-------------------------------------------------------------+
|                        React Frontend                       |
|   (Zustand State, Axios Client, Responsive Glassmorphic UI)  |
+------------------------------------+------------------------+
                                     |
              REST APIs (HTTPS)      |   WebSocket Stream (Socket.IO)
         JWT auth, Subscriptions,    |   Updates every 1.0s (Rooms)
         Holdings updates            |   
                                     v
+-------------------------------------------------------------+
|                      Express HTTP Server                    |
|          Routes, Middlewares, Handlers, Controllers         |
+------------------------------------+------------------------+
                                     |
                                     v
+-------------------------------------------------------------+
|                  Stock Price Simulation Ticker               |
|      (Bounded Random Walk algorithm ticking every 1.0s)      |
+------------------------------------+------------------------+
                                     |
                                     v
+-------------------------------------------------------------+
|                     Persistence Layer                       |
|           MongoDB Atlas / Mongoose (Fallback: Memory)       |
+-------------------------------------------------------------+
```

---

## 📈 Bounded Random Walk Algorithm

To avoid unrealistic chaotic price swings, ApexBroker models price changes using a **Bounded Random Walk** with upward drift pressure:

$$\Delta P_t = P_t \times \sigma \times (R - 0.49 + d)$$

$$P_{t+1} = \text{Clamp}\left(P_t + \Delta P_t, P_{\min}, P_{\max}\right)$$

Where:
- $P_t$ = Current stock price
- $\sigma$ = Volatility coefficient (specific to each stock)
- $R$ = Random number drawn uniformly from $[0, 1)$
- $d$ = Positive upward drift parameter (creates a realistic long-term bull market)
- $P_{\min}, P_{\max}$ = Hard price boundaries. If breached, the direction reverses to simulate buyer/seller support levels.

### Asset Configurations
- **GOOG**: Bounds: $100–$250, Volatility: 0.15%, Drift: +0.01%
- **TSLA**: Bounds: $80–$350, Volatility: 0.35%, Drift: +0.02%
- **AMZN**: Bounds: $100–$300, Volatility: 0.18%, Drift: +0.015%
- **META**: Bounds: $300–$650, Volatility: 0.22%, Drift: +0.01%
- **NVDA**: Bounds: $500–$1500, Volatility: 0.45%, Drift: +0.03%

---

## 📡 Socket.IO WebSocket Specifications

To ensure scalability and isolate broadcasts to relevant users, the server utilizes **Socket.IO Room Channels**:
1. When a client connects, they must supply their JWT token in the handshake: `{ auth: { token: "..." } }`.
2. The server checks the token, identifies the user, and auto-joins their socket to stock rooms matching their active subscriptions, e.g., `stock:TSLA` or `stock:NVDA`.
3. The server broadcasts price updates exclusively to room scopes (e.g. `io.to('stock:TSLA').emit('stockUpdate', data)`). 
4. Users **only receive update packets for stocks they are actively subscribed to**, avoiding global broadcast overhead.

### Socket Events Reference
- `connection` (Client -> Server): Authenticates the handshake, joins active rooms.
- `syncSubscriptions` (Client -> Server): Emits an array of active stock symbols. Server leaves previous stock rooms and joins the new ones.
- `stockUpdate` (Server -> Client): Pushes live updates every 1.0 second.
  ```json
  {
    "symbol": "TSLA",
    "price": 184.25,
    "change": 4.25,
    "changePercent": 2.36,
    "high": 185.00,
    "low": 178.50,
    "updatedAt": "2026-06-14T13:28:00Z"
  }
  ```

---

## 🛠️ API Routes Documentation

All request bodies are JSON. Protected routes require `Authorization: Bearer <JWT_TOKEN>`.

### Authentication
- `POST /api/auth/register`: Create a new account.
- `POST /api/auth/login`: Authenticate credentials, return token.
- `GET /api/auth/me`: Get profile, subscriptions, and holdings.

### Stocks & Positions
- `GET /api/stocks`: Retrieve current values, high/low points of all 5 index stocks.
- `PUT /api/stocks/subscriptions`: Update user subscriptions. Body: `{ "subscriptions": ["TSLA", "NVDA"] }`.
- `PUT /api/stocks/holdings`: Update user portfolio shares count. Body: `{ "symbol": "TSLA", "quantity": 15 }`.

---

## ⚙️ Development & Setup Instructions

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher.
- **MongoDB**: Standard local instance running on `mongodb://localhost:27017` or a MongoDB Atlas URI string.
  > [!NOTE]
  > **Mock Database Mode**: If MongoDB is not running, ApexBroker automatically boots in **Mock Mode**, using an in-memory database store so you can evaluate the entire application instantly without configuring databases!

### 2. File Structure Outline
```
d:\Escrow Stack\
├── backend/            # Express, Mongoose, Socket.IO & Simulation
├── frontend/           # React, Tailwind, Zustand & Recharts
└── package.json        # Workspace Scripts Runner
```

### 3. Installation
Run the following script from the root workspace directory to install all client and server dependencies:
```bash
npm run install:all
```

### 4. Running the Application
To launch both servers in development mode concurrently:
```bash
npm run dev
```
- **Backend API Server**: Runs on `http://localhost:5000`
- **Frontend Vite Application**: Runs on `http://localhost:3000` (automatically proxies requests to `http://localhost:5000`)

---

## 🧪 Testing & Verification

We have implemented an automated integration verification suite to test user registration, credential authorization, subscription isolation, and portfolio holdings updates.

Run the test suite in the backend directory:
```bash
npm run test:backend
```

### Manual QA Guide
1. Launch the application and open `http://localhost:3000`.
2. Register a new user account.
3. Observe the loading skeleton. Once loaded, click the plus sign `+` next to any stock (e.g. `TSLA` or `NVDA`) to subscribe.
4. Once subscribed, observe the card immediately connects to the live feed, showing ticking price fluctuations, flash alerts, and a real-time sparkline.
5. Click the card to load the detailed historical Area Chart.
6. Under **Portfolio Summary**, increment the share count of any subscribed stock using the `+`/`-` buttons.
7. Verify that the portfolio value, daily return, and Recharts Pie Chart update in real-time alongside price fluctuations.
