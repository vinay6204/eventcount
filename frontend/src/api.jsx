import axios from "axios";

// "/api" -> Vercel par frontend aur backend ek hi domain par hain, isliye seedha /api
// Local par vite.config.js ka proxy /api ko localhost:5000 (backend) par bhej deta hai
const api = axios.create({
  baseURL: "/api",
});

export default api;
