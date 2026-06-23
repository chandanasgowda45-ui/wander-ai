const app = require('./app');
const mongoose = require('mongoose');
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB Database successfully.');
  })
  .catch((err) => {
    console.error('❌ CRITICAL: MongoDB connection failed.');
    console.error(JSON.stringify(err, null, 2));
    console.dir(err.reason, { depth: 10 });
    console.log("TEST OPENROUTER:", process.env.OPENROUTER_API_KEY);
    if (process.env.NODE_ENV === 'production') process.exit(1);
  });

// Launch server listener
const server = app.listen(PORT, () => {
  console.log(`🚀 WanderAI API Server running on port ${PORT}`);
  console.log(`📡 Health check endpoint: http://localhost:${PORT}/health`);
});

// Handle graceful shutdowns
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received. Closing HTTP server gracefully...');
  server.close(() => {
    console.log('HTTP server closed.');
    mongoose.connection.close(false).then(() => {
      console.log('MongoDB connection closed.');
      process.exit(0);
    });
  });
});
