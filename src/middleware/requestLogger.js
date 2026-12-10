import { logger } from '../logger.js';

// Hovmästaren: antecknar varje gäst och skickar den vidare med next()
export function requestLogger(req, res, next) {
  const startedAt = performance.now();

  // 'finish' = svaret är skickat. res är en Writable stream, samma event som i föreläsning 3.
  res.on('finish', () => {
    const duration = Math.round(performance.now() - startedAt);
    logger.info(`${req.method} ${req.originalUrl} → ${res.statusCode} (${duration} ms)`);
  });

  next();
}
