// backend/middlewares/cors.js
const cors = require('cors');

// Whitelist dari env — comma-separated.
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

console.log('[CORS] Whitelist:', ALLOWED_ORIGINS.join(', ') || '(kosong)');

module.exports = cors({
    origin: (origin, callback) => {
        // Request tanpa Origin (curl, server-to-server, health check) → izinkan
        if (!origin) return callback(null, true);

        if (
            ALLOWED_ORIGINS.includes(origin) ||
            origin.endsWith('.run.app') ||
            origin.startsWith('http://localhost:') ||
            origin.startsWith('http://127.0.0.1:')
        ) {
            return callback(null, true);
        }

        console.warn(`[CORS] Ditolak: Origin="${origin}". Whitelist: ${ALLOWED_ORIGINS.join(', ')}`);
        callback(new Error('CORS_DENIED'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
});