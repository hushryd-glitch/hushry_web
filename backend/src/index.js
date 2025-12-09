require('dotenv').config();

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const { connectDatabase } = require('./config/database');
const { validateEnvironment } = require('./config/environment');
const { sanitizeResponseMiddleware, verifyApiKeysSecurity } = require('./services/securityService');
const { initializeSocketServer } = require('./services/socketService');

const app = express();
const server = http.createServer(app);

// Validate environment variables at startup
let config;
try {
  config = validateEnvironment();
  console.log('✓ Environment configuration validated');
  
  // Verify API keys are securely loaded
  const securityCheck = verifyApiKeysSecurity();
  if (!securityCheck.secure) {
    console.warn('⚠ API key security issues:', securityCheck.issues.join(', '));
  } else {
    console.log('✓ API keys security verified');
  }
} catch (error) {
  console.error('✗ Environment validation failed:', error.message);
  process.exit(1);
}

// Security middleware
app.use(helmet());
app.use(cors({
  origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(',').map(s => s.trim()),
  credentials: true
}));

// Request parsing middleware
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Security middleware to sanitize responses (prevent API key exposure)
app.use(sanitizeResponseMiddleware);

// Serve static files from uploads folder (for local document storage)
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'hushryd-api'
  });
});

// API routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/super-admin', require('./routes/superAdmin'));
app.use('/api/sos', require('./routes/sos'));
app.use('/api/driver', require('./routes/driver'));
app.use('/api/trips', require('./routes/trips'));
app.use('/api/search', require('./routes/search'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/tracking', require('./routes/tracking'));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  
  // Don't expose internal errors in production
  const statusCode = err.statusCode || 500;
  const message = process.env.NODE_ENV === 'production' && statusCode === 500
    ? 'Internal server error'
    : err.message;
  
  res.status(statusCode).json({ error: message });
});

const PORT = process.env.PORT || 5000;

// Start server
const startServer = async () => {
  try {
    await connectDatabase();
    console.log('✓ Database connected');
    
    // Initialize Socket.io with HTTP server
    initializeSocketServer(server);
    
    server.listen(PORT, () => {
      console.log(`✓ Server running on port ${PORT}`);
      console.log(`✓ WebSocket server ready`);
    });
  } catch (error) {
    console.error('✗ Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();

module.exports = { app, server };
