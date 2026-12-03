# 🎬 CineVault

A full-stack **MERN + Socket.IO** movie discovery and community review web application with a sleek **red & black cinema theme**, powered by the **TMDB API v3** and **MongoDB Atlas**.

---

## ✨ Features

- **Featured Trending Hero Carousel**: Auto-rotating showcase of top trending movies with high-res backdrops, IMDb/TMDB ratings, genres, and plot previews.
- **Multi-Genre Home & 100+ Movies Browse**:
  - Home page organized into **Trending Now** plus **Action, Sci-Fi, Comedy, Horror, Thriller, Drama, and Animation** rows.
  - Browse page with **13 working genre filters**, **Movies / Series** type filter, **100+ movies** on pure scroll, and **infinite-scroll search**.
- **Movie Detail Page**:
  - Full movie metadata (poster, genres, runtime, rating, vote count, plot, director, writer, cast, language).
  - **▶ Watch Now** external search redirect (`movieboxonline.net`).
  - **+ Add to Watchlist** toggle persisted in `localStorage`.
- **Real-Time Community Reviews & Audience Parameter (Socket.IO)**:
  - Leave reviews with **5 color-coded verdict tags**: `Peak Cinema`, `Must Watch`, `Good Good`, `Not Worth`, `Garbage`.
  - Live **Audience Parameter** bar showing percentage breakdown and overall community verdict.
  - Reviews appear and delete in real time across connected users via Socket.IO movie rooms (`movie:<id>`), persisted in MongoDB Atlas.
- **User Authentication & Live Profile**:
  - Signup, Login, and Profile editing (`PUT /user/:id`) backed by **MongoDB Atlas**.
  - Protected `/profile` route (redirects to `/login` when signed out).
  - Live online user count, active sessions list, and cross-tab profile sync via Socket.IO.

---

## 🛠️ Tech Stack

**Frontend (`client/`)**
- React 19 + Vite 8
- Tailwind CSS v4
- React Router DOM v7
- Socket.IO Client

**Backend (`server/`)**
- Node.js + Express 5
- MongoDB Atlas + Mongoose 9
- Socket.IO 4
- TMDB API v3 (`api.tmdb.org/3`)
- `dotenv` & `cors`

---

## 📁 Project Structure

```text
CineVault-stream/
├── client/
│   ├── src/
│   │   ├── assets/          # Static images & fallback poster (god.jpg)
│   │   ├── component/       # Movie card & responsive Sidebar
│   │   ├── page/            # Home, Browse, MovieDetail, Watchlist, Profile, Login, SignUP
│   │   ├── utils/           # Auth localStorage helpers
│   │   ├── socket.js        # Socket.IO client instance
│   │   ├── App.jsx          # Routes & global socket listeners
│   │   └── index.css        # Tailwind CSS & custom scrollbar
│   ├── .env                 # VITE_API_URL
│   └── package.json
│
└── server/
    ├── config/db.js         # MongoDB Atlas connection
    ├── controllers/         # authController, movieController, reviewController
    ├── models/              # User, Review
    ├── routes/              # authRoutes, movieRoutes, reviewRoutes
    ├── .env                 # PORT, MONGO_URL, TMDB_API_KEY
    ├── index.js             # Express + HTTP + Socket.IO server entry point
    └── package.json
```

---

## ⚙️ Environment Variables

### `server/.env`
```env
PORT=1000
MONGO_URL=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/cineDB?retryWrites=true&w=majority
TMDB_API_KEY=<your_tmdb_v3_api_key>
```

### `client/.env`
```env
VITE_API_URL=http://localhost:1000
```

---

## 🚀 Getting Started

### 1. Clone & Install Dependencies

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Configure Environment Files
Create `server/.env` and `client/.env` using the templates above.

### 3. Run Locally

```bash
# Terminal 1 - Start Backend (http://localhost:1000)
cd server
node index.js

# Terminal 2 - Start Frontend (http://localhost:5173)
cd client
npm run dev
```

---

## 📡 API Endpoints

### Auth (`/`)
| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/signup` | Register a new user |
| `POST` | `/login` | Authenticate user |
| `PUT` | `/user/:id` | Update user profile name |

### Movies (`/api`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/home` | Featured trending hero movies + genre rows |
| `GET` | `/api/discover?genre=all&type=` | Discover 100+ movies or filter by genre/type |
| `GET` | `/api/search?q=&page=&type=` | Search movies & series |
| `GET` | `/api/trending` | Weekly trending movies |
| `GET` | `/api/movie/:id` | Full movie/series details & credits |

### Reviews (`/api/reviews`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/reviews/:movieId` | Get all reviews for a movie |
| `POST` | `/api/reviews/:movieId` | Post a review (emits `review:added`) |
| `DELETE` | `/api/reviews/:reviewId` | Delete own review (emits `review:deleted`) |

---

## ⚡ Socket.IO Events

| Event | Direction | Purpose |
|---|---|---|
| `user:login` / `user:logout` | Client → Server | Track active user sessions |
| `users:online` | Server → All | Broadcast online user count & active sessions |
| `user:activity` | Server → Others | Live login notification toast |
| `profile:updated` / `profile:synced` | Bidirectional | Sync profile edits across tabs |
| `movie:join` / `movie:leave` | Client → Server | Join/leave `movie:<id>` room |
| `review:added` / `review:deleted` | Server → Room | Live review & audience parameter updates |
