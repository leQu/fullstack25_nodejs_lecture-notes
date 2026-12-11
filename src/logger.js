// winston från föreläsning 8: loggar med nivå och tid, som går att söka i.
import path from 'node:path';
import winston from 'winston';

const { combine, timestamp, json, simple } = winston.format;

export const logger = winston.createLogger({
  level: 'info',
  transports: [
    // Terminalen. På Render är det den som syns under Logs.
    new winston.transports.Console({ format: simple() }),
  ],
});

// Lokalt sparar vi också till filer, som JSON med tid.
// I produktion låter vi bli: disken på Render töms vid varje omstart, så filerna försvinner ändå.
if (process.env.NODE_ENV !== 'production') {
  const logsDir = path.join(import.meta.dirname, '..', 'logs');
  const fileFormat = combine(timestamp(), json());
  logger.add(new winston.transports.File({
    filename: path.join(logsDir, 'error.log'),
    level: 'error',
    format: fileFormat,
  }));
  logger.add(new winston.transports.File({
    filename: path.join(logsDir, 'combined.log'),
    format: fileFormat,
  }));
}
