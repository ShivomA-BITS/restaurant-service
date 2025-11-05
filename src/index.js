const express = require('express');
const fs = require('fs');
const yaml = require('yaml');
const promClient = require('prom-client');
const { v4: uuidv4 } = require('uuid');
const logger = require('./logger');
const config = require('./config');

const app = express();
app.use(express.json());

app.use((req, res, next) => {
  const cid = req.headers['x-correlation-id'] || uuidv4();
  req.correlationId = cid;
  res.setHeader('x-correlation-id', cid);
  next();
});

app.use((req, res, next) => {
  req._start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - req._start;
    logger.info({ method: req.method, path: req.path, status: res.statusCode, duration_ms: ms, correlationId: req.correlationId });
  });
  next();
});

app.get('/health', (req, res) => res.json({ status: 'ok', service: config.SERVICE_NAME, port: config.PORT }));

promClient.collectDefaultMetrics();
app.get('/metrics', async (req, res) => {
  res.setHeader('Content-Type', promClient.register.contentType);
  res.end(await promClient.register.metrics());
});

if (fs.existsSync('./openapi.yaml')) {
  const raw = fs.readFileSync('./openapi.yaml', 'utf8');
  const doc = yaml.parse(raw);
  const swaggerUi = require('swagger-ui-express');
  app.use('/v1/docs', swaggerUi.serve, swaggerUi.setup(doc));
}

const port = config.PORT || 3002;
app.listen(port, () => logger.info({ msg: 'service listening', service: config.SERVICE_NAME, port }));
