# <p align="center"><img src="frontend/images/logo.png" alt="Connectify Logo" width="250"/><br>Connectify</p>

<p align="center">
  <strong>A Premium, Full-Stack Social Media Platform</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License MIT">
  <img src="https://img.shields.io/badge/Node.js-%3E%3D%2018.0.0-green.svg" alt="Node.js Version">
  <img src="https://img.shields.io/badge/MongoDB-%3E%3D%206.0-green.svg" alt="MongoDB Version">
  <img src="https://img.shields.io/badge/Express-4.18.2-lightgrey.svg" alt="Express Version">
  <img src="https://img.shields.io/badge/PRs-Welcome-brightgreen.svg" alt="PRs Welcome">
</p>

---

## 📖 Overview

**Connectify** is a modern, responsive, and feature-rich social media application built as an internship project for **CodeAlpha**. It features a robust backend architecture using Node.js, Express, and MongoDB, paired with a highly responsive, custom-styled frontend built with vanilla HTML, CSS, and JavaScript.

Designed with industry-standard design principles, Connectify includes authentication, personalized user feeds, post creation/deletion, interactive comments, a dynamic follow/unfollow system, and custom profiles.

---

## ✨ Features Breakdown

| Module | Features & Implementation Details |
| :--- | :--- |
| 🔑 **Authentication** | Secure registration and login with passwords hashed using `bcryptjs` (10 rounds). Protected pages check for stateless JSON Web Tokens (JWT) stored client-side. |
| 📰 **Interactive Feed** | A chronological home feed showcasing posts from all users (newest first). Built-in support for live comment counts and real-time-like like counts. |
| 📝 **Post Management** | Create posts with text content, and securely delete your own posts (backed by owner-verification checks in the API layer). |
| ❤️ **Likes & Reactions** | Toggle likes on posts. The database enforces a strict one-like-per-user constraint using a composite unique index on the Likes collection. |
| 💬 **Comments System** | Interactive comment threads under each post. Users can quickly add comments and instantly see updates. |
| 👥 **Social Graph** | A robust follow/unfollow subsystem preventing self-follows and duplicates. Updates user stats (follower/following counts) dynamically. |
| 👤 **User Profiles** | Editable profiles where users can update their display name, bio, and view detailed statistics (total posts, followers, and following count). |

---

## 🛠️ Tech Stack & Libraries

### Frontend
- **HTML5 & CSS3**: Custom responsive layouts using a polished HSL-based design system (Glassmorphism, custom scrollbars, and modern UI tokens).
- **Vanilla JavaScript (ES6+)**: Dynamic DOM manipulation, modular API helpers using `fetch`, and event-driven updates.

### Backend
- **Node.js & Express.js**: High-performance RESTful API endpoints utilizing MVC (Model-View-Controller) architecture.
- **MongoDB & Mongoose**: Schemas with validator rules, pre-save hooks, and indexes for performant queries.

### Security & Utilities
- **bcryptjs**: Safe hashing of user credentials.
- **jsonwebtoken (JWT)**: Secure stateless sessions.
- **dotenv**: Environment variable management.

---

## 🗂️ Project Directory Structure

```text
Connectify/
├── backend/
│   ├── src/
│   │   ├── config/         # MongoDB connection & configuration
│   │   ├── controllers/    # Request handlers (auth, user, post, comment, like, follow)
│   │   ├── middleware/     # Auth checks, error handling, route protection
│   │   ├── models/         # Mongoose Schemas (User, Post, Comment, Like, Follower)
│   │   ├── routes/         # REST API routers
│   │   └── utils/          # Token generation and custom helper functions
│   ├── .env                # Local environment secrets (ignored by Git)
│   ├── package.json        # Backend dependencies & script entrypoints
│   └── server.js           # Server startup script and static files deployment
└── frontend/
    ├── index.html          # Gateway file redirecting users based on login state
    ├── login.html          # Authentication login page
    ├── register.html       # Account creation page
    ├── feed.html           # Main social feed interface
    ├── profile.html        # Public profile / dashboard interface
    ├── images/
    │   └── logo.png        # Official Connectify branding logo
    ├── css/
    │   ├── style.css       # Unified design tokens (colors, variables, resets)
    │   ├── auth.css        # Specific styling for login and signup cards
    │   ├── feed.css        # Responsive layouts for cards, feed items, and modals
    │   └── profile.css     # Profile stats grid and layout structures
    └── js/
        ├── api.js          # Centralized network module for all API calls
        ├── auth.js         # Register, Login, and session handling
        ├── feed.js         # Core logic for post loading, liking, and commenting
        └── profile.js      # Profile update forms and follower logic
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** v18.0.0 or higher
- **MongoDB** (Local instance running on port `27017` or a **MongoDB Atlas** cloud cluster URI)

---

### Step-by-Step Installation

#### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd CodeAlpha_Connectify
```

#### 2. Configure Environment Variables
Navigate to the `backend/` directory and create an `.env` file (or update the existing one):
```bash
cd backend
touch .env
```
Add the following configuration variables inside your `.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/connectify
JWT_SECRET=your_super_secret_high_entropy_key_here
```
> **Note:** If you are using **MongoDB Atlas**, replace `MONGODB_URI` with your connection string (e.g., `mongodb+srv://<username>:<password>@cluster.mongodb.net/connectify?retryWrites=true&w=majority`).

#### 3. Install Dependencies
Install all backend dependencies:
```bash
npm install
```

#### 4. Run the Application

*   **Development Mode (Recommended - automatically reloads on changes):**
    ```bash
    npm run dev
    ```
*   **Production Mode:**
    ```bash
    npm start
    ```

#### 5. Open in Browser
Open **[http://localhost:5000](http://localhost:5000)** in your preferred web browser. The Express server serves the static frontend assets automatically!

---

## 🔌 API Documentation Reference

All API routes are prefixed with `/api`.

### 🔑 Authentication (`/api/auth`)
| Method | Endpoint | Authorization | Description |
| :--- | :--- | :---: | :--- |
| **POST** | `/register` | Public | Register a new account. |
| **POST** | `/login` | Public | Authenticate user & return JWT. |
| **POST** | `/logout` | Public | Standardized client-side session clearance. |

### 👤 Users (`/api/users`)
| Method | Endpoint | Authorization | Description |
| :--- | :--- | :---: | :--- |
| **GET** | `/:id` | Public | Retrieve a user's details and social statistics. |
| **PUT** | `/:id` | JWT Required | Update name and bio information. |

### 📝 Posts (`/api/posts`)
| Method | Endpoint | Authorization | Description |
| :--- | :--- | :---: | :--- |
| **GET** | `/` | Public | Fetch all posts sorted chronologically (newest first). |
| **POST** | `/` | JWT Required | Publish a new text post. |
| **DELETE**| `/:id` | JWT Required | Remove a post (validates ownership). |

### 💬 Comments (`/api/comments`)
| Method | Endpoint | Authorization | Description |
| :--- | :--- | :---: | :--- |
| **POST** | `/` | JWT Required | Post a comment under an existing post. |
| **GET** | `/:postId` | Public | Fetch all comments associated with a post. |

### ❤️ Likes (`/api/likes`)
| Method | Endpoint | Authorization | Description |
| :--- | :--- | :---: | :--- |
| **POST** | `/:postId` | JWT Required | Like a post. |
| **DELETE**| `/:postId` | JWT Required | Unlike a post. |

### 👥 Follow System (`/api`)
| Method | Endpoint | Authorization | Description |
| :--- | :--- | :---: | :--- |
| **POST** | `/follow/:userId` | JWT Required | Follow a target user. |
| **DELETE**| `/unfollow/:userId`| JWT Required | Unfollow a target user. |

---

## 🛡️ Security Best Practices Implemented

1.  **Secure Password Storage**: Utilizes `bcryptjs` which implements key stretching to resist brute-force attacks.
2.  **Stateless API Security**: JWTs verify the client identity on every protected route.
3.  **XSS (Cross-Site Scripting) Prevention**: User inputs are rendered using browser `textContent` or escaped using custom utility helpers to neutralize HTML injection.
4.  **Database Integrity**: Strict relational constraints (e.g. single likes, single follows) are handled by compound unique keys on MongoDB schemas.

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
