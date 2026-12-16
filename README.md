# RigMarket

Peer-to-peer used PC hardware marketplace with an automated hardware compatibility and bottleneck engine (CSC336 Web Technologies — COMSATS University Islamabad).

## Tech Stack
- **Frontend:** React.js (Vite), React Router, Axios, Bootstrap 5 + custom CSS
- **Backend:** Node.js (ES Modules), Express.js, Mongoose, JWT, bcrypt
- **Database:** MongoDB
- **Security:** Helmet, CORS, express-rate-limit

## Project Structure
- `server/` — Express REST API (`routes -> controllers -> services -> models`)
- `client/` — React + Vite SPA

## Local Setup
1. Copy `server/.env.example` to `server/.env` and fill in your MongoDB URI and JWT secret.
2. Copy `client/.env.example` to `client/.env`.
3. Install dependencies:
   ```bash
   cd server && npm install
   cd ../client && npm install
