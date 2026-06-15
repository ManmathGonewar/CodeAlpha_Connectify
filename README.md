# <p align="center"><img src="frontend/images/logo.png" alt="Connectify Logo" width="230"/><br>Connectify — Full Stack Social Media Platform</p>

<p align="center">
  <strong>A premium, responsive, and production-ready social media ecosystem.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License MIT">
  <img src="https://img.shields.io/badge/Node.js-%3E%3D%2018.0.0-green.svg" alt="Node.js Version">
  <img src="https://img.shields.io/badge/MongoDB-%3E%3D%206.0-green.svg" alt="MongoDB Version">
  <img src="https://img.shields.io/badge/Express-4.18.2-lightgrey.svg" alt="Express Version">
  <img src="https://img.shields.io/badge/PRs-Welcome-brightgreen.svg" alt="PRs Welcome">
</p>

---

## 📖 Table of Contents
1. [System Architecture](#-system-architecture)
2. [Features Breakdown](#-features-breakdown)
3. [How It Works (Under the Hood)](#-how-it-works-under-the-hood)
4. [Project Directory Structure](#-project-directory-structure)
5. [Getting Started (Cloning & Running)](#-getting-started-cloning--running)
6. [Detailed Database Configuration](#-detailed-database-configuration)
7. [API Documentation Reference](#-api-documentation-reference)
8. [Security Implementation](#-security-implementation)
9. [Troubleshooting Common Issues](#-troubleshooting-common-issues)
10. [License & Academic Usage Disclaimer](#-license--academic-usage-disclaimer)
11. [Author & Owner](#-author--owner)

---

## 🏗️ System Architecture

Connectify is designed using the **MVC (Model-View-Controller)** pattern on the backend, while the frontend operates as a single-origin static web application served directly by Express.

```mermaid
graph TD
    A["Client Browser (HTML/CSS/JS)"] -->|"1. Fetch Requests + JWT Header"| B["Express Router (routes/)"]
    A -->|"Serves Webpages (Static)"| G["Express Static Middleware (server.js)"]
    B -->|"2. Checks JWT"| C["Auth Middleware (auth.js)"]
    C -->|"3. Routes to Request Handler"| D["Controllers (controllers/)"]
    D -->|"4. Reads/Writes Data"| E["Mongoose Models (models/)"]
    E -->|"5. SQL-like Queries"| F[("MongoDB Database (Local / Atlas)")]
```

---

## ✨ Features Breakdown

*   **🔑 Secure Authentication**: Sign up and login using cryptographically salted password hashes (`bcryptjs` with 10 rounds). Standard-compliant JSON Web Tokens (JWT) manage stateless user sessions.
*   **📰 Interactive Feed**: Chronological display of user posts (newest first). Integrates real-time comments display and dynamic post liking.
*   **📝 Post Management**: Write posts with text and delete your own posts safely. Backend APIs verify post ownership before performing deletes.
*   **❤️ DB-Enforced Likes**: Likes are toggled instantly. Double likes are prevented at the database schema level using composite keys.
*   **💬 Active Comments**: Quick comment thread interactions built with clean, responsive pop-up modals.
*   **👥 Social Network Graph**: Follow/Unfollow mechanics update follower and following metrics instantly. Self-follows are blocked on the API level.
*   **👤 Personal Profiles**: View and edit display name, profile bios, and showcase user statistics (Posts, Followers, and Following).

---

## 🔍 How It Works (Under the Hood)

### 1. The Frontend Flow
*   **Centralized API Client (`frontend/js/api.js`)**: All communication with the server goes through a customized `fetch` wrapper. It checks if a JWT `token` exists in `localStorage` and automatically attaches it under the `Authorization: Bearer <token>` HTTP header.
*   **State Management**: If a user is logged out, `frontend/index.html` detects the missing token and automatically redirects the browser to `login.html`. Once logged in, the token is saved, and the user is redirected to `feed.html`.

### 2. The Backend Flow
*   **Serving Frontend Files**: The Express entrypoint (`backend/server.js`) utilizes `express.static` to serve static pages (`feed.html`, `profile.html`, etc.) directly from the `frontend/` directory.
*   **Middleware Pipeline**: When an API request comes in:
    1.  It is parsed as JSON (`express.json()`).
    2.  If the route requires authentication, it passes through the JWT validation middleware (`backend/src/middleware/auth.js`).
    3.  If authorized, the controller performs operations on the database models.
    4.  Errors are caught and parsed by a global centralized error handler (`backend/src/middleware/errorHandler.js`).

---

## 🗂️ Project Directory Structure

```text
Connectify/
├── backend/
│   ├── src/
│   │   ├── config/         # Database client connector (db.js)
│   │   ├── controllers/    # API controllers containing logic handlers
│   │   ├── middleware/     # JWT authentication and error catchers
│   │   ├── models/         # MongoDB Schemas (User, Post, Comment, Like, Follower)
│   │   ├── routes/         # REST API routers linking controllers to paths
│   │   └── utils/          # JWT generation & input validation helper scripts
│   ├── .env                # Secret environment variables (Ignored by Git)
│   ├── package.json        # Project packages configuration & run scripts
│   └── server.js           # Express server entry point
└── frontend/
    ├── index.html          # Gateway file routing users based on login state
    ├── login.html          # Login card component
    ├── register.html       # Signup card component
    ├── feed.html           # Social media home dashboard
    ├── profile.html        # Customizable user profile page
    ├── images/
    │   └── logo.png        # Official Connectify branding logo
    ├── css/
    │   ├── style.css       # Shared design variables, fonts, resets, scrollbars
    │   ├── auth.css        # Styles for login/signup layouts
    │   ├── feed.css        # Layouts for post cards, modals, navigation
    │   └── profile.css     # Profile grids and edit modes
    └── js/
        ├── api.js          # Shared api caller logic and token manager
        ├── auth.js         # Authentication page triggers
        ├── feed.js         # Operations to load posts, like, and comment
        └── profile.js      # Profiles editing and rendering logic
```

---

## 🚀 Getting Started (Cloning & Running)

Follow these instructions to clone, configure, and boot up the application on a local machine.

### Step 1: Clone the Repository
Clone the repository using Git and navigate to the project root directory:
```bash
git clone <your-repository-url>
cd CodeAlpha_Connectify
```

### Step 2: Configure Environment Variables
1. Navigate to the `backend/` folder:
   ```bash
   cd backend
   ```
2. Create a file named `.env`:
   ```bash
   touch .env
   ```
3. Open `.env` and fill it with your settings:
   ```env
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/connectify
   JWT_SECRET=your_custom_secure_secret_key_here
   ```

### Step 3: Install Dependencies
Run the install command inside the `backend/` folder:
```bash
npm install
```

### Step 4: Run the Server
*   **Development Mode (Reboots dynamically as you code):**
    ```bash
    npm run dev
    ```
*   **Production Mode:**
    ```bash
    npm start
    ```

### Step 5: Access the Web App
Open your browser and navigate to:
```text
http://localhost:5000
```
*(The system will redirect you automatically to `login.html` if you don't have an active account.)*

---

## 🗄️ Detailed Database Configuration

Connectify requires **MongoDB** to function. You have two options to set it up:

### Option A: Local MongoDB (Fastest for Offline Development)
1. Download and install [MongoDB Community Server](https://www.mongodb.com/try/download/community) and [MongoDB Compass](https://www.mongodb.com/try/download/compass).
2. Start the MongoDB service on your local machine:
   * **Linux (systemd):** `sudo systemctl start mongod`
   * **macOS (Homebrew):** `brew services start mongodb-community`
   * **Windows:** Starts automatically as a background service.
3. Keep your `MONGODB_URI` set to `mongodb://localhost:27017/connectify` inside your `backend/.env` file.

### Option B: MongoDB Atlas (Cloud Database - Shared/Global Deployment)
1. Register for a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a Free Shared Cluster.
3. In the **Network Access** tab, click **Add IP Address** and choose **Allow Access From Anywhere** (IP `0.0.0.0/0`) so your server can connect.
4. In the **Database Access** tab, create a database user with read/write access.
5. Click **Connect** on your cluster, select **Drivers**, and copy the connection string.
6. Replace your `backend/.env` configuration:
   ```env
   MONGODB_URI=mongodb+srv://<db_username>:<db_password>@cluster.xxxx.mongodb.net/connectify?retryWrites=true&w=majority
   ```

---

## 🔌 API Documentation Reference

### 🔑 Authentication (`/api/auth`)
*   `POST /api/auth/register`: Register new user. Requires `username`, `email`, and `password`.
*   `POST /api/auth/login`: Authenticate and return JWT token. Requires `email` and `password`.
*   `POST /api/auth/logout`: Clears the local storage token (handled on client-side).

### 👤 Users (`/api/users`)
*   `GET /api/users/:id`: Returns profile statistics (followers, following, posts counts).
*   `PUT /api/users/:id`: Updates name and bio. (Requires Auth Token).

### 📝 Posts (`/api/posts`)
*   `GET /api/posts`: Returns all posts.
*   `POST /api/posts`: Creates a new text post. (Requires Auth Token).
*   `DELETE /api/posts/:id`: Deletes target post (ownership checked on backend). (Requires Auth Token).

### 💬 Comments (`/api/comments`)
*   `POST /api/comments`: Add comment. Requires `postId` and `content`. (Requires Auth Token).
*   `GET /api/comments/:postId`: Fetch all comments for a specific post.

### ❤️ Likes (`/api/likes`)
*   `POST /api/likes/:postId`: Likes the post. (Requires Auth Token).
*   `DELETE /api/likes/:postId`: Unlikes the post. (Requires Auth Token).

### 👥 Follows (`/api`)
*   `POST /api/follow/:userId`: Follows a user. (Requires Auth Token).
*   `DELETE /api/unfollow/:userId`: Unfollows a user. (Requires Auth Token).

---

## 🛡️ Security Implementation

*   **Bcrypt Passwords**: Passwords are never saved as raw text. They undergo cryptographical salting and hashing.
*   **Stateless Protection**: Routes containing critical modifications (writing posts, editing profiles) run through JWT authorization guard checks.
*   **XSS Mitigation**: The frontend processes raw user inputs strictly through DOM element properties (`element.textContent`) and sanitizes data via escape utilities to disable malicious scripts.
*   **Composite Unique Keys**: Compound database models (e.g. Likes, Follows) enforce data uniqueness directly in MongoDB, eliminating multi-click race conditions.

---

## 🛠️ Troubleshooting Common Issues

### 1. Error: `ECONNREFUSED`
*   **Cause**: The Node server is trying to connect to MongoDB, but the database service is not running.
*   **Solution**: Make sure local MongoDB is running (`sudo systemctl start mongod`) or double-check that your MongoDB Atlas URI password and username are correct.

### 2. Error: `EADDRINUSE: port already in use :::5000`
*   **Cause**: Another server is already running on port 5000.
*   **Solution**: Change the `PORT` inside `backend/.env` to another number (e.g., `PORT=5001`), or kill the existing process using:
    *   **Linux/macOS:** `fuser -k 5000/tcp`
    *   **Windows (Command Prompt):** `netstat -ano | findstr :5000` followed by `taskkill /PID <PID_NUMBER> /F`

### 3. JWT Secret warnings
*   **Cause**: The JWT secret is undefined or set to default values.
*   **Solution**: Ensure your `backend/.env` file contains a strong random string under `JWT_SECRET`.

---

## ⚖️ License & Academic Usage Disclaimer

This project is licensed under the **MIT License** (see the [LICENSE](file:///media/max/New%20Volume/CodeAlpha_Connectify/LICENSE) file for details).

### 🎓 Academic & Internship Use
- **Purpose**: Developed as a project showcase for a software development internship at **CodeAlpha**.
- **Educational Use**: Highly recommended for college projects, university submissions, portfolios, or learning Full-Stack JavaScript development.
- **Commercial Disclaimer**: While the MIT License permits commercial reuse and customization, this codebase was built primarily as a demonstration of skills. If you choose to adapt it for commercial businesses or production-grade products, we highly recommend performing thorough load testing, adding API rate-limiting, and employing external media storage hosting.

---

## 👤 Author & Owner

- **Developer / Owner:** **Manmath Gonewar**
- **Email:** [manmathgonewar@gmail.com](mailto:manmathgonewar@gmail.com)
- **Role:** Full-Stack Developer & Project Lead
