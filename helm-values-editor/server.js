/**
 * Helm Values Editor - Express API Server
 * 
 * REST API for reading/writing IVIG Helm values across environments (dev, test, prod).
 * Provides endpoints for file I/O, validation, and product metadata.
 * 
 * Usage: node server.js
 * Configuration: .env file in project root
 */

import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import yaml from 'js-yaml';

// Load environment configuration
dotenv.config();

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || 'localhost';
const HELM_CHART_PATH = process.env.HELM_CHART_PATH || '../smarterkit';
const CHART_PATH = path.resolve(__dirname, HELM_CHART_PATH);
const VALUES_PATH = path.join(CHART_PATH, 'values');

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Logging helper
const log = (level, msg) => console.log(`[${level}] ${new Date().toISOString()} - ${msg}`);

// ============================================================================
// API ROUTES
// ============================================================================

/**
 * GET /api/environments
 * Returns available Helm value environments
 */
app.get('/api/environments', (req, res) => {
  try {
    const valuesDir = path.join(CHART_PATH, 'values');
    
    // Discover environment files: values-dev.yaml, values-test.yaml, values-prod.yaml
    const environments = ['dev', 'test', 'prod'].filter(env => {
      const filePath = path.join(valuesDir, `values-${env}.yaml`);
      return fs.existsSync(filePath);
    });
    
    if (environments.length === 0) {
      log('warn', 'No environment files found. Expected: values-dev.yaml, values-test.yaml, values-prod.yaml');
    }
    
    res.json({ environments, basePath: CHART_PATH });
  } catch (error) {
    log('error', `GET /api/environments: ${error.message}`);
    res.status(500).json({ error: 'Failed to list environments' });
  }
});

/**
 * GET /api/values/:env
 * Returns parsed YAML values for specified environment
 */
app.get('/api/values/:env', (req, res) => {
  try {
    const { env } = req.params;
    const filePath = path.join(CHART_PATH, 'values', `values-${env}.yaml`);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: `Environment values file not found: ${env}` });
    }
    
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const values = yaml.load(fileContent) || {};
    
    res.json({ environment: env, values, file: filePath });
  } catch (error) {
    log('error', `GET /api/values/${req.params.env}: ${error.message}`);
    res.status(500).json({ error: 'Failed to read values file' });
  }
});

/**
 * POST /api/values/:env
 * Saves YAML values for specified environment
 * Body: { yaml: "..." } or { values: {...} }
 */
app.post('/api/values/:env', (req, res) => {
  try {
    const { env } = req.params;
    const { yaml: yamlContent, values } = req.body;
    const filePath = path.join(CHART_PATH, 'values', `values-${env}.yaml`);
    
    // Convert to YAML string if values object provided
    let contentToWrite = yamlContent;
    if (!yamlContent && values) {
      contentToWrite = yaml.dump(values, { 
        indent: 2, 
        lineWidth: 120,
        quotingType: '"'
      });
    }
    
    if (!contentToWrite) {
      return res.status(400).json({ error: 'Either yaml or values required in request body' });
    }
    
    // Backup existing file before writing
    if (fs.existsSync(filePath)) {
      const backup = `${filePath}.backup-${new Date().toISOString().slice(0, 10)}`;
      fs.copyFileSync(filePath, backup);
      log('info', `Backup created: ${backup}`);
    }
    
    // Write new file
    fs.writeFileSync(filePath, contentToWrite, 'utf-8');
    
    log('info', `Values updated for environment: ${env}`);
    res.json({ 
      success: true, 
      saved: true, 
      environment: env,
      file: filePath,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    log('error', `POST /api/values/${req.params.env}: ${error.message}`);
    res.status(500).json({ error: 'Failed to save values file' });
  }
});

/**
 * GET /api/products
 * Returns metadata about products in the IVIG ecosystem
 */
app.get('/api/products', (req, res) => {
  try {
    // Product definitions with relationships and categories
    const products = [
      {
        id: 'ivig',
        name: 'IVIG / WebSphere Liberty',
        category: 'compute',
        description: 'IBM Verify Identity Governance identity and access management platform',
        dependencies: ['ivd-server', 'postgresql', 'mq'],
        icon: '🖥️',
        color: '#0043CE' // IBM Blue
      },
      {
        id: 'ivd-server',
        name: 'IBM Verify Directory Server',
        category: 'directory',
        description: 'LDAP directory server for identity data storage',
        dependencies: [],
        icon: '📂',
        color: '#8A3FFC' // Purple
      },
      {
        id: 'ivd-proxy',
        name: 'IBM Verify Directory Proxy',
        category: 'directory',
        description: 'LDAP proxy for access control and load balancing',
        dependencies: ['ivd-server'],
        icon: '🌐',
        color: '#8A3FFC'
      },
      {
        id: 'isvdi',
        name: 'IBM Security Directory Integrator',
        category: 'integration',
        description: 'Identity data integration and sync between systems',
        dependencies: ['ivd-server', 'postgresql', 'mq'],
        icon: '🔄',
        color: '#FF832B' // Orange
      },
      {
        id: 'isvart',
        name: 'IBM Security Access and Authorization Toolkit',
        category: 'integration',
        description: 'Access request and approval workflows',
        dependencies: ['postgresql'],
        icon: '✅',
        color: '#FF832B'
      },
      {
        id: 'postgresql',
        name: 'Amazon Aurora PostgreSQL',
        category: 'storage',
        description: 'Managed relational database for IVIG and integration services',
        dependencies: [],
        icon: '🗄️',
        color: '#24A148' // Green
      },
      {
        id: 'mq',
        name: 'IBM MQ / Message Broker',
        category: 'messaging',
        description: 'Message queue for asynchronous communication',
        dependencies: [],
        icon: '📨',
        color: '#198038' // Dark Green
      }
    ];
    
    res.json({ products });
  } catch (error) {
    log('error', `GET /api/products: ${error.message}`);
    res.status(500).json({ error: 'Failed to retrieve product metadata' });
  }
});

/**
 * GET /api/products/:id
 * Returns detailed configuration schema for specified product
 */
app.get('/api/products/:id', (req, res) => {
  try {
    const { id } = req.params;
    
    // Product configuration schemas (can be expanded from PRODUCT-CONFIGURATION-CATALOG.md)
    const schemas = {
      'ivig': {
        id: 'ivig',
        name: 'IVIG / WebSphere Liberty',
        properties: {
          replicas: { type: 'integer', default: 2, min: 1, max: 10 },
          resources: { 
            type: 'object',
            properties: {
              cpu: { type: 'string', default: '2000m' },
              memory: { type: 'string', default: '2Gi' }
            }
          },
          tls: { type: 'object', properties: { enabled: { type: 'boolean', default: false } } }
        }
      },
      'ivd-server': {
        id: 'ivd-server',
        name: 'Directory Server',
        properties: {
          replicas: { type: 'integer', default: 1, min: 1, max: 5 },
          backend: { type: 'string', default: 'postgresql' }
        }
      },
      'postgresql': {
        id: 'postgresql',
        name: 'Aurora PostgreSQL',
        properties: {
          replicas: { type: 'integer', default: 1, min: 1, max: 15 },
          external: { type: 'boolean', default: false }
        }
      }
      // Additional product schemas can be added here
    };
    
    if (!schemas[id]) {
      return res.status(404).json({ error: `Product not found: ${id}` });
    }
    
    res.json(schemas[id]);
  } catch (error) {
    log('error', `GET /api/products/${req.params.id}: ${error.message}`);
    res.status(500).json({ error: 'Failed to retrieve product schema' });
  }
});

/**
 * POST /api/validate
 * Validates values against schema for specified environment
 * Body: { values: {...}, environment: "prod" }
 */
app.post('/api/validate', (req, res) => {
  try {
    const { values, environment } = req.body;
    
    if (!values || !environment) {
      return res.status(400).json({ error: 'values and environment required' });
    }
    
    const errors = [];
    
    // Basic validation rules
    if (values.ivig?.replicas) {
      if (environment === 'prod' && values.ivig.replicas < 3) {
        errors.push('IVIG must have at least 3 replicas in production');
      }
      if (typeof values.ivig.replicas !== 'number' || values.ivig.replicas < 1) {
        errors.push('IVIG replicas must be a positive integer');
      }
    }
    
    if (values.postgresql?.replicas) {
      if (typeof values.postgresql.replicas !== 'number' || values.postgresql.replicas < 1) {
        errors.push('PostgreSQL replicas must be a positive integer');
      }
    }
    
    res.json({ 
      valid: errors.length === 0, 
      errors,
      environment,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    log('error', `POST /api/validate: ${error.message}`);
    res.status(500).json({ error: 'Validation failed' });
  }
});

/**
 * GET /api/schemas/product-config
 * Returns full product configuration schema (from PRODUCT-CONFIGURATION-CATALOG.md)
 */
app.get('/api/schemas/product-config', (req, res) => {
  try {
    // Load schema from JSON file if available
    const schemaPath = path.join(__dirname, 'schemas', 'product-config.json');
    if (fs.existsSync(schemaPath)) {
      const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
      return res.json(schema);
    }
    
    // Fallback to default schema
    res.json({
      $schema: 'http://json-schema.org/draft-07/schema#',
      title: 'IVIG Helm Values Configuration',
      type: 'object',
      properties: {
        ivig: { type: 'object' },
        ivd: { type: 'object' },
        postgresql: { type: 'object' },
        mq: { type: 'object' }
      }
    });
  } catch (error) {
    log('error', `GET /api/schemas/product-config: ${error.message}`);
    res.status(500).json({ error: 'Failed to retrieve schema' });
  }
});

// ============================================================================
// STATIC ROUTES
// ============================================================================

/**
 * GET /
 * Serves the main SPA index.html
 */
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============================================================================
// ERROR HANDLERS
// ============================================================================

/**
 * 404 Handler
 */
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found', path: req.path });
});

/**
 * Global error handler
 */
app.use((err, req, res, next) => {
  log('error', `Unhandled error: ${err.message}`);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// ============================================================================
// SERVER STARTUP
// ============================================================================

const server = app.listen(PORT, HOST, () => {
  log('info', `✓ Helm Values Editor server running on http://${HOST}:${PORT}`);
  log('info', `✓ Chart path: ${CHART_PATH}`);
  log('info', `✓ Environment: ${process.env.NODE_ENV || 'development'}`);
  log('info', `✓ Ready to edit Helm values`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  log('info', 'SIGTERM received, shutting down gracefully...');
  server.close(() => {
    log('info', 'Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  log('info', 'SIGINT received, shutting down gracefully...');
  server.close(() => {
    log('info', 'Server closed');
    process.exit(0);
  });
});

export default app;
