const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');

// Load env variables
dotenv.config();

const app = express();

// Apply safety middlewares
app.use(helmet());
app.use(cors({
  origin: '*', // Allow all origins for development stage
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
}));

// Apply global parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Global Rate Limiting (60 requests per minute)
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests from this IP, please try again after 60 seconds.'
    }
  }
});
app.use(limiter);

// Health Check Route
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    data: {
      uptime: process.uptime(),
      message: 'WanderAI backend is active and healthy.'
    }
  });
});

// Import Feature Routers
const authRoutes = require('./modules/auth/authRoutes');
const placeRoutes = require('./modules/places/placeRoutes');
const routeRoutes = require('./modules/routes/routeRoutes');
const aiRoutes = require('./modules/ai/aiRoutes');
const safetyRoutes = require('./modules/safety/safetyRoutes');

console.log('Debug - authRoutes:', typeof authRoutes, authRoutes instanceof express.Router);
console.log('Debug - placeRoutes:', typeof placeRoutes, placeRoutes instanceof express.Router);
console.log('Debug - routeRoutes:', typeof routeRoutes, routeRoutes instanceof express.Router);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/places', placeRoutes);
app.use('/api/v1/routes', routeRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/safety', safetyRoutes);

// Global 404 Route handler
app.use((req, res, next) => {
  res.status(404).json({
    status: 'error',
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `The endpoint '${req.originalUrl}' does not exist on this server.`
    }
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(err.status || 500).json({
    status: 'error',
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: err.message || 'An unexpected internal error occurred on our servers.'
    }
  });
});

module.exports = app;
