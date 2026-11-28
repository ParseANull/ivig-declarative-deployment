// We map only values with a chart consumer; paths are arrays because dotted keys can be literal.
import { parseDocument, isMap } from 'yaml';

export const components = [
  { id: 'access', name: 'User access', lane: 0, note: 'Ingress and external access are managed separately.', fields: [] },
  { id: 'ivig', name: 'IVIG / Liberty', lane: 1, fields: [
    { path: ['services', 'isvgim', 'config', 'replicas'], label: 'Application replicas', type: 'number', min: 1 },
    { path: ['services', 'isvgim', 'ports', 'https'], label: 'HTTPS port', type: 'number', min: 1, max: 65535 },
  ] },
  { id: 'isvdi', name: 'Directory Integrator', lane: 2, flag: ['general', 'install', 'deployIsvdi'], fields: [
    { path: ['general', 'install', 'deployIsvdi'], label: 'Deploy ISVDI', type: 'boolean' },
    { path: ['services', 'isvdi', 'replicas'], label: 'Dispatcher replicas', type: 'number', min: 1 },
    { path: ['services', 'isvdi', 'ports', 'object'], label: 'Dispatcher object port', type: 'number', min: 1, max: 65535 },
  ], note: 'The chart uses the object port in the pod and startup script. RMI connectivity requires runtime verification.' },
  { id: 'standalone', name: 'Standalone endpoint', lane: 2, unverified: true,
    note: 'No standalone integration endpoint has been mapped to chart values. Its deployment and configuration remain to be verified.', fields: [] },
  { id: 'mq', name: 'IBM MQ', lane: 3, note: 'MQ is part of the chart; its deployment topology is not controlled here.', fields: [] },
  { id: 'proxy', name: 'Operational IVD Proxy', lane: 4, flag: ['services', 'isvdproxy', 'enabled'], readOnly: true, fields: [
    { path: ['ldap', 'ldapserver.ip'], label: 'IVIG LDAP host', type: 'string' },
    { path: ['ldap', 'ldapserver.port'], label: 'IVIG LDAP port', type: 'number', min: 1, max: 65535 },
  ], note: 'Required operationally. Proxy templates exist, but enabling them with chart defaults fails rendering; routing, replication and failover remain unverified.' },
  { id: 'directory', name: 'IVD Directory', lane: 4, flag: ['general', 'install', 'deployLdap'], fields: [
    { path: ['general', 'install', 'deployLdap'], label: 'Deploy chart directory', type: 'boolean' },
    { path: ['services', 'isvd', 'rootSuffix'], label: 'Root suffix', type: 'string' },
  ], note: 'Kubernetes pod count is not directory replication.' },
  { id: 'database', name: 'PostgreSQL / Aurora', lane: 5, fields: [
    { path: ['general', 'install', 'deployDb'], label: 'Deploy internal database', type: 'boolean' },
    { path: ['db', 'ip'], label: 'External database host', type: 'string', requiredWhenExternal: true },
    { path: ['db', 'port'], label: 'External database port', type: 'number', min: 1, max: 65535, requiredWhenExternal: true, optional: true },
    { path: ['db', 'forcedJdbcUrl'], label: 'Explicit JDBC URL (no credentials)', type: 'string' },
    { path: ['db', 'name'], label: 'Database name', type: 'string' },
    { path: ['db', 'dbtype'], label: 'Database type', type: 'string', choices: ['DB2', 'ORACLE', 'POSTGRES', 'POSTGRESQL'] },
    { path: ['db', 'security.protocol'], label: 'Database security protocol', type: 'string' },
  ], note: 'Production uses an external Aurora database. Infrastructure is managed separately.' },
];

export const get = (object, path) => path.reduce((value, key) => value?.[key], object);

export function merge(base, overlay) {
  const result = Object.assign(Object.create(null), base);
  for (const [key, value] of Object.entries(overlay || {})) {
    if (value === null) delete result[key];
    else if (value && typeof value === 'object' && !Array.isArray(value)) {
      const current = result[key];
      result[key] = merge(current && typeof current === 'object' && !Array.isArray(current) ? current : {}, value);
    } else result[key] = value;
  }
  return result;
}

export function parseDraft(raw) {
  const doc = parseDocument(raw, { uniqueKeys: true });
  if (doc.errors.length) throw new Error(doc.errors.map(error => error.message).join('; '));
  if (doc.contents && !isMap(doc.contents)) throw new Error('The environment override must be a YAML mapping.');
  return doc;
}

export function updateDraft(raw, path, value) {
  const doc = parseDraft(raw);
  doc.setIn(path, value);
  return String(doc);
}

export function fieldError(field, value, effective) {
  const jdbcValue = get(effective, ['db', 'forcedJdbcUrl']);
  const explicitJdbcUrl = typeof jdbcValue === 'string' && jdbcValue.trim();
  if (field.requiredWhenExternal && get(effective, ['general', 'install', 'deployDb']) === false && !explicitJdbcUrl &&
      (value === undefined || value === null || value === '')) return 'Required for an external database.';
  if (value === '' && field.type === 'number' && !field.optional) return 'Enter a number.';
  if (value === undefined || value === null || value === '') return '';
  if (field.type === 'string' && typeof value !== 'string') return 'Enter text.';
  if (field.choices && (typeof value !== 'string' || !field.choices.includes(value.toUpperCase()))) return `Use ${field.choices.join(', ')} or leave blank.`;
  if (field.type === 'number' && (!Number.isInteger(Number(value)) || Number(value) < field.min || (field.max && Number(value) > field.max))) {
    return `Enter an integer from ${field.min}${field.max ? ` to ${field.max}` : ' or greater'}.`;
  }
  if (field.type === 'boolean' && typeof value !== 'boolean') return 'Enter true or false.';
  return '';
}

export function sourceFor(path, override, config, defaults) {
  if (get(override, path) !== undefined) return 'Environment override';
  if (get(config, path) !== undefined) return 'Product configuration';
  if (get(defaults, path) !== undefined) return 'Chart default';
  return 'Not set';
}
