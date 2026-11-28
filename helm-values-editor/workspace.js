// We expose an environment override as an explicitly saved, conflict-checked draft.
import { Router } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { parseDocument } from 'yaml';
import { components, fieldError, get, merge } from './src/model.js';

const environments = new Set(['dev', 'test', 'prod']);
const digest = text => crypto.createHash('sha256').update(text).digest('hex');

function parseMapping(text, label) {
  const document = parseDocument(text, { uniqueKeys: true });
  if (document.errors.length) {
    throw new Error(`${label}: ${document.errors.map(error => error.message).join('; ')}`);
  }
  const value = document.toJS();
  if (value !== null && (typeof value !== 'object' || Array.isArray(value))) {
    throw new Error(`${label} must contain a YAML mapping`);
  }
  return value || {};
}

function sensitivePaths(value, prefix = []) {
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) => {
    const next = [...prefix, key];
    const sensitive = /(password|passwd|adminpwd|credentials|secret|token|apikey|activationkey|licensekey|ldapkey|isvdikey|isvartkey|riskkey)$/i.test(key.replace(/[._-]/g, ''));
    if (sensitive && typeof child === 'string' && child.trim() && !child.startsWith('secret:')) {
      return [next.join('.')];
    }
    if (/jdbcurl/i.test(key) && typeof child === 'string' && /(?:password|passwd|pwd)\s*=|:\/\/[^/@:]+:[^/@]+@/i.test(child)) {
      return [next.join('.')];
    }
    return sensitivePaths(child, next);
  });
}

export function workspaceRouter(chartPath) {
  const router = Router();
  const getFile = env => environments.has(env) ? path.join(chartPath, 'values', `values-${env}.yaml`) : null;

  router.get('/:env', (req, res) => {
    const file = getFile(req.params.env);
    if (!file) return res.status(400).json({ error: 'Unknown environment' });
    try {
      const raw = fs.readFileSync(file, 'utf8');
      const defaults = fs.readFileSync(path.join(chartPath, 'values.yaml'), 'utf8');
      const config = fs.readFileSync(path.join(chartPath, 'values-config.yaml'), 'utf8');
      res.json({
        environment: req.params.env,
        raw,
        version: digest(raw),
        defaults: parseMapping(defaults, 'values.yaml'),
        config: parseMapping(config, 'values-config.yaml'),
        override: parseMapping(raw, 'Environment override'),
      });
    } catch (error) {
      console.error('Unable to load workspace:', error.message);
      res.status(error.code === 'ENOENT' ? 404 : error.code ? 500 : 422).json({ error: error.message });
    }
  });

  router.put('/:env', (req, res) => {
    const file = getFile(req.params.env);
    if (!file) return res.status(400).json({ error: 'Unknown environment' });
    const { raw, version } = req.body || {};
    if (typeof raw !== 'string' || typeof version !== 'string') {
      return res.status(400).json({ error: 'YAML text and its original version are required' });
    }
    let temp;
    try {
      const values = parseMapping(raw, 'Environment override');
      const sensitive = sensitivePaths(values);
      if (sensitive.length) {
        return res.status(422).json({ error: `Use a Secret reference instead of sensitive values: ${sensitive.join(', ')}` });
      }
      const defaults = parseMapping(fs.readFileSync(path.join(chartPath, 'values.yaml'), 'utf8'), 'values.yaml');
      const config = parseMapping(fs.readFileSync(path.join(chartPath, 'values-config.yaml'), 'utf8'), 'values-config.yaml');
      const effective = merge(merge(defaults, config), values);
      const errors = components.flatMap(component => component.fields.flatMap(field => {
        const error = fieldError(field, get(effective, field.path), effective);
        return error ? [`${field.path.join(' / ')}: ${error}`] : [];
      }));
      if (errors.length) return res.status(422).json({ error: errors.join('; ') });
      const current = fs.readFileSync(file, 'utf8');
      if (digest(current) !== version) {
        return res.status(409).json({ error: 'The file changed on disk. Reload it before saving.' });
      }
      temp = `${file}.${crypto.randomUUID()}.tmp`;
      fs.writeFileSync(temp, raw, { flag: 'wx' });
      fs.renameSync(temp, file);
      res.json({ version: digest(raw) });
    } catch (error) {
      console.error('Unable to save workspace:', error.message);
      res.status(error.code === 'ENOENT' ? 404 : error.code ? 500 : 422).json({ error: error.message });
    } finally {
      if (temp && fs.existsSync(temp)) {
        try { fs.unlinkSync(temp); }
        catch (error) { console.error('Unable to remove temporary values file:', error.message); }
      }
    }
  });
  return router;
}
