import axios from 'axios';
const base = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const API = axios.create({ baseURL: base + '/api' });
export default API;
