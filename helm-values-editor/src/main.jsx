// We keep the diagram, YAML panel, and profile proposals on one unsaved draft.
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, InlineNotification, Modal, Select, SelectItem, TextInput, Theme, Toggle } from '@carbon/react';
import { scaleBand } from 'd3';
import { components, fieldError, get, merge, parseDraft, sourceFor, updateDraft } from './model';
import '@carbon/styles/css/styles.css';
import './styles.css';

const lanes = ['Access', 'Application', 'Integration', 'Messaging', 'Directory', 'Data'];
const replicaPath = ['services', 'isvgim', 'config', 'replicas'];
const integratorReplicaPath = ['services', 'isvdi', 'replicas'];
const labelPath = path => path.join(' / ');
const topologyDefaults = { haBackends: 2, reporting: false };
const maxTargetBackends = 6;
const maxStoredTargetBackends = 100;

async function request(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || `Request failed (${response.status})`);
  return result;
}

function Diagram({ selected, onSelect, effective, errors, profile, onToggle, editable, topology, onAddDirectory }) {
  const x = scaleBand().domain(lanes).range([8, 1742]).paddingInner(0.04);
  const backendCount = profile === 'ha' ? topology.haBackends : 1;
  const height = Math.max(470, 340 + backendCount * 80);
  const byLane = lanes.map((_, lane) => components.filter(item => item.lane === lane));
  const positions = Object.fromEntries(byLane.flatMap((items, lane) => items.map((item, index) => [
    item.id, { x: x(lanes[lane]) + (x.bandwidth() - 260) / 2,
      y: lane === 4 ? (item.id === 'proxy' ? 90 : 280) :
        items.length === 1 ? 180 : lane === 2 ? 132 + index * 174 : 180 + index * 120 },
  ])));
  const links = [['access', 'ivig'], ['ivig', 'proxy'], ['ivig', 'database']];
  const directoryX = positions.directory.x;
  return <svg className="architecture" viewBox={`0 0 1750 ${height}`} role="group" aria-label={`${profile === 'ha' ? 'High availability' : 'Minimal'} architecture swimlanes`}>
    {lanes.map(lane => <g key={lane}>
      <rect x={x(lane)} y="8" width={x.bandwidth()} height={height - 16} rx="9" className="lane" />
      <text x={x(lane) + 14} y="35" className="lane-label">{lane}</text>
      {lane === 'Directory' && <text x={x(lane) + 14} y="55" className="lane-note">Target topology only: VERIFY</text>}
      {profile === 'ha' && lane === 'Data' && <text x={x(lane) + 14} y="55" className="lane-note">HA: managed externally</text>}
    </g>)}
    {[['RMI endpoint', 65], ['Standalone endpoint', 285]].map(([name, top]) =>
      <g key={name}>
        <rect x={x('Integration') + 6} y={top} width={x.bandwidth() - 12} height={top === 65 ? 200 : 115} rx="6" className="lane-partition" />
        <text x={x('Integration') + 16} y={top + 20} className="partition-label">{name}</text>
      </g>)}
    {links.map(([from, to]) => {
      const start = positions[from];
      const end = positions[to];
      const d = to === 'database'
        ? `M ${start.x + 130} ${start.y + 72} V ${height - 25} H ${end.x + 130} V ${end.y + 72}`
          : to === 'proxy'
            ? `M ${start.x + 260} ${start.y + 36} H ${start.x + 270} V 275 H ${end.x - 10} V ${end.y + 36} H ${end.x}`
          : `M ${start.x + 260} ${start.y + 36} H ${end.x}`;
      return <path key={`${from}-${to}`} className="connection" d={d} />;
    })}
    {Array.from({ length: backendCount }, (_, index) => <g key={index}>
      <path className="connection" d={`M ${directoryX} 126 H ${directoryX - 8} V ${316 + index * 80} H ${directoryX}`} />
      {topology.reporting && <path className={`connection reporting-connection ${index === 0 ? 'reporting-fallback' : 'reporting-preferred'}`}
        aria-label={index === 0 ? 'Reporting fallback (illustrative)' : 'Reporting preferred (illustrative)'}
        d={`M ${directoryX + 260} 216 H ${directoryX + 268} V ${316 + index * 80} H ${directoryX + 260}`} />}
    </g>)}
    {topology.reporting && <g transform={`translate(${directoryX},180)`} className="diagram-node gap"
      role="button" tabIndex="0" aria-label="Reporting proxy: Target only; routing unverified"
      onClick={() => onSelect('directory')} onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect('directory'); }
      }}>
      <rect width="260" height="72" rx="8" />
      <text x="14" y="25" className="node-name">Reporting proxy</text>
      <text x="14" y="49" className="node-status attention">Target only; routing unverified</text>
    </g>}
    {components.flatMap(item => Array.from({ length: item.id === 'directory' ? backendCount : 1 }, (_, index) => {
      const { x, y } = positions[item.id];
      const top = y + (item.id === 'directory' ? index * 80 : 0);
      const enabled = item.flag ? get(effective, item.flag) === true &&
        (item.id !== 'proxy' || get(effective, ['general', 'install', 'deployLdap']) === true) : true;
      const issue = errors[item.id];
      const status = issue ? `${issue} needs attention` : item.unverified ? 'Not mapped; VERIFY' : item.id === 'proxy' ? 'Required; chart render blocked' : item.id === 'ivig'
        ? `Application pods: ${get(effective, replicaPath) ?? 'not set'}` : enabled ? 'Applicable' : 'Not deployed by chart';
      const name = item.id === 'directory' && index > 0 ? `${item.name} target ${index + 1}` : item.name;
      const replicaValue = item.id === 'ivig' ? get(effective, replicaPath) :
        item.id === 'isvdi' ? get(effective, integratorReplicaPath) ?? 1 : undefined;
      const replicas = Number(replicaValue);
      const canAddReplica = editable && enabled && replicaValue !== '' &&
        Number.isSafeInteger(replicas) && replicas >= 1 && replicas < Number.MAX_SAFE_INTEGER;
      return <g key={`${item.id}-${index}`} transform={`translate(${x},${top})`} data-component={item.id} data-index={index + 1}>
        <g className={`diagram-node ${item.id === 'directory' ? 'directory-target' : ''} ${selected === item.id ? 'selected' : ''} ${(!enabled && !item.readOnly) || item.unverified ? 'inactive' : ''} ${item.readOnly ? 'gap' : ''}`}
        role="button" tabIndex="0" aria-label={`${name}: ${item.id === 'directory' ? `Target only; chart ${enabled ? 'enabled' : 'disabled'}` : status}`} aria-pressed={selected === item.id}
        onClick={() => onSelect(item.id)} onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(item.id); }
        }}>
        {item.id === 'ivig' && Number(get(effective, replicaPath)) > 1 && <rect className="replica-stack" x="7" y="-6" width="253" height="72" rx="8" />}
        <rect width="260" height="72" rx="8" />
        <text x="14" y="25" className="node-name">{item.id === 'directory' ? `IVD Directory target ${index + 1}` : item.name}</text>
        <text x="14" y="49" className={`node-status ${issue || item.readOnly ? 'attention' : ''}`}>{item.id === 'directory' ? 'Target only; replication VERIFY' : status}</text>
        {item.id === 'directory' && topology.reporting && <text x="14" y="64" className="node-status">
          {index === 0 ? 'Operational / reporting fallback (example)' : 'Reporting preferred (example)'}
        </text>}
        {item.id === 'ivig' && Array.from({ length: Math.min(3, Math.max(0, Number(get(effective, replicaPath)) || 0)) }, (_, index) =>
          <rect key={index} className="replica-marker" x="226" y={15 + index * 14} width="19" height="9" rx="2" />)}
        {item.flag && !item.readOnly && (item.id !== 'directory' || index === 0) && <foreignObject x="184" y="16" width="70" height="38">
          <button xmlns="http://www.w3.org/1999/xhtml" className="node-toggle" disabled={!editable}
            aria-label={`${enabled ? 'Disable' : 'Enable'} ${item.name}`}
            onClick={event => { event.stopPropagation(); onToggle(item.flag, !enabled); }}>
            {enabled ? 'On' : 'Off'}
          </button>
        </foreignObject>}
        </g>
        {(item.id === 'ivig' || item.id === 'isvdi' || (item.id === 'directory' && index === backendCount - 1)) &&
          <foreignObject x="112" y="72" width="36" height="36">
            <button xmlns="http://www.w3.org/1999/xhtml" className="node-add"
              aria-label={item.id === 'directory' ? 'Add IVD Directory target' : `Add ${item.name} replica`}
              title={item.id === 'directory'
                ? (profile !== 'ha' ? 'Select High availability to add directory targets' :
                  topology.haBackends >= maxTargetBackends ? 'Maximum directory targets reached' : 'Add a browser-local directory target')
                : 'Add a replica to the unsaved Helm draft'}
              disabled={item.id === 'directory' ? profile !== 'ha' || topology.haBackends >= maxTargetBackends : !canAddReplica}
              onKeyDown={event => event.stopPropagation()}
              onClick={event => {
                event.stopPropagation();
                if (item.id === 'directory') onAddDirectory();
                else onToggle(item.id === 'ivig' ? replicaPath : integratorReplicaPath, replicas + 1);
                onSelect(item.id);
              }}>+</button>
          </foreignObject>}
      </g>;
    }))}
  </svg>;
}

function Field({ field, effective, override, config, defaults, onChange, disabled }) {
  const value = get(effective, field.path);
  const error = fieldError(field, value, effective);
  const id = `field-${field.path.join('-').replaceAll('.', '-')}`;
  const help = `${labelPath(field.path)} · ${sourceFor(field.path, override, config, defaults)}`;
  return <div className={`field ${error ? 'field-error' : ''}`} data-path={field.path.join('.')}>
    {field.type === 'boolean'
      ? <Toggle id={id} labelText={field.label} labelA="Off" labelB="On" toggled={value === true} disabled={disabled}
          onToggle={checked => onChange(field.path, checked)} />
      : <TextInput id={id} labelText={field.label} value={value ?? ''} disabled={disabled}
          type={field.type === 'number' ? 'number' : 'text'} invalid={Boolean(error)} invalidText={error}
          placeholder={error ? 'Value needed' : 'Not set'} onChange={event => {
            const input = event.target.value;
            onChange(field.path, field.type === 'number' && input !== '' ? Number(input) : input);
          }} />}
    <p className="field-source">{help}</p>
  </div>;
}

function YamlOutline({ value, selected, onSelect, path = [] }) {
  return <ul className="yaml-outline">
    {Object.entries(value).map(([key, child]) => {
      const currentPath = [...path, key];
      const component = components.find(item => item.fields.some(field => JSON.stringify(field.path) === JSON.stringify(currentPath)));
      const branch = child && typeof child === 'object' && !Array.isArray(child);
      return <li key={key}>
        {component ? <button className={selected === component.id ? 'outline-selected' : ''} onClick={() => onSelect(component.id)}>
          {key}: {branch ? '' : JSON.stringify(child)}
        </button> : <span>{key}: {branch ? '' : JSON.stringify(child)}{!branch && <span className="outline-unmapped"> · not mapped</span>}</span>}
        {branch && <YamlOutline value={child} selected={selected} onSelect={onSelect} path={currentPath} />}
      </li>;
    })}
  </ul>;
}

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('editor-theme') || 'white');
  const [environments, setEnvironments] = useState([]);
  const [environment, setEnvironment] = useState('');
  const [workspace, setWorkspace] = useState(null);
  const [raw, setRaw] = useState('');
  const [profile, setProfile] = useState('minimal');
  const [topology, setTopology] = useState(topologyDefaults);
  const [proposal, setProposal] = useState(null);
  const [selected, setSelected] = useState('ivig');
  const [panelVisible, setPanelVisible] = useState(true);
  const [pinned, setPinned] = useState(true);
  const [rawView, setRawView] = useState(false);
  const [notice, setNotice] = useState('');
  const [saveReview, setSaveReview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);

  const parsed = useMemo(() => {
    try { return { value: parseDraft(raw).toJS() || {}, error: '' }; }
    catch (error) { return { value: {}, error: error.message }; }
  }, [raw]);
  const effective = useMemo(() => merge(merge(workspace?.defaults || {}, workspace?.config || {}), parsed.value), [workspace, parsed]);
  const dirty = Boolean(workspace && raw !== workspace.raw);
  const selectedComponent = components.find(item => item.id === selected);
  const errors = Object.fromEntries(components.map(item => [item.id, item.fields.filter(field => fieldError(field, get(effective, field.path), effective)).length]));
  const errorCount = Object.values(errors).reduce((sum, count) => sum + count, 0);

  useEffect(() => {
    request('/api/environments').then(result => {
      setEnvironments(result.environments);
      if (result.environments.length) setEnvironment(result.environments[0]);
      else setNotice('No environment values files were found.');
    }).catch(error => setNotice(error.message));
  }, []);

  useEffect(() => {
    if (!environment) return;
    let active = true;
    setLoading(true);
    setWorkspace(null);
    try {
      const saved = localStorage.getItem(`editor-topology-${environment}`);
      const value = saved ? JSON.parse(saved) : topologyDefaults;
      if (!Number.isInteger(value.haBackends) || value.haBackends < 2 ||
          value.haBackends > maxStoredTargetBackends || typeof value.reporting !== 'boolean') {
        throw new Error('Stored topology target is invalid.');
      }
      setTopology(value);
    } catch (error) {
      setTopology(topologyDefaults);
      setNotice(`Could not load topology targets: ${error.message}`);
    }
    request(`/api/workspaces/${encodeURIComponent(environment)}`)
      .then(result => { if (active) { setWorkspace(result); setRaw(result.raw); } })
      .catch(error => { if (active) setNotice(error.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [environment]);

  useEffect(() => {
    localStorage.setItem('editor-theme', theme);
  }, [theme]);

  useEffect(() => {
    const warn = event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function setValue(path, value) {
    try { setRaw(updateDraft(raw, path, value)); setNotice(''); }
    catch (error) { setNotice(`Could not update ${labelPath(path)}: ${error.message}`); }
  }

  function updateTopology(next) {
    try {
      localStorage.setItem(`editor-topology-${environment}`, JSON.stringify(next));
      setTopology(next);
      setNotice('');
    } catch (error) {
      setNotice(`Could not save local topology targets: ${error.message}`);
    }
  }

  function chooseProfile(next) {
    if (next !== profile) setProposal({ profile: next, replicas: next === 'ha' ? 2 : 1 });
  }

  function chooseEnvironment(next) {
    if (next === environment) return;
    if (dirty && !window.confirm('Discard unsaved changes and switch environments?')) return;
    setNotice('');
    setEnvironment(next);
    setProfile('minimal');
  }

  async function save() {
    setSaving(true);
    try {
      const result = await request(`/api/workspaces/${encodeURIComponent(environment)}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw, version: workspace.version }),
      });
      setWorkspace({ ...workspace, raw, version: result.version });
      setSaveReview(false);
      setNotice('Environment override saved. No deployment was performed.');
    } catch (error) { setSaveReview(false); setNotice(`Save failed: ${error.message}`); }
    finally { setSaving(false); }
  }

  return <Theme theme={theme} className="app">
    <header className="topbar">
      <div><p className="eyebrow">IBM VERIFY IDENTITY GOVERNANCE</p><h1>Environment designer</h1></div>
      <div className="top-controls">
        <a href="/diagrams.html">Design diagrams</a>
        <Select id="environment" labelText="Environment" value={environment} disabled={!environments.length}
          onChange={event => chooseEnvironment(event.target.value)}>
          {!environments.length && <SelectItem value="" text="None available" />}
          {environments.map(env => <SelectItem key={env} value={env} text={env.toUpperCase()} />)}
        </Select>
        <Button kind="ghost" size="sm" onClick={() => setTheme(theme === 'white' ? 'g100' : 'white')}>
          {theme === 'white' ? 'Dark theme' : 'Light theme'}
        </Button>
      </div>
    </header>
    <main>
      <div className="toolbar">
        <div><h2>Architecture</h2><p>Choose a target profile and select a component to configure it.</p></div>
        <div className="profile-controls" role="group" aria-label="Deployment profile">
          <button disabled={!workspace || Boolean(parsed.error)} className={profile === 'minimal' ? 'active' : ''} aria-pressed={profile === 'minimal'} onClick={() => chooseProfile('minimal')}>Minimal</button>
          <button disabled={!workspace || Boolean(parsed.error)} className={profile === 'ha' ? 'active' : ''} aria-pressed={profile === 'ha'} onClick={() => chooseProfile('ha')}>High availability</button>
        </div>
      </div>
      {notice && <InlineNotification title="Editor notice" subtitle={notice} kind={notice.startsWith('Environment override saved') ? 'success' : 'warning'} lowContrast onCloseButtonClick={() => setNotice('')} />}
      <div className="workspace">
        <section className="canvas" aria-label="Architecture diagram">
          <div className="canvas-heading"><span>{profile === 'ha' ? 'HIGH AVAILABILITY TARGET' : 'MINIMAL TARGET'}</span><span>{errorCount} values need attention · 1 topology concern</span></div>
          <p className="diagram-help">Directory nodes and reporting routes show local targets, not deployed resources. When local LDAP is enabled, the chart defines one backend; full rendering, replication and routing remain unverified. Gray components are not deployed or mapped.</p>
          {workspace && <Diagram selected={selected} onSelect={id => { setSelected(id); if (!pinned) setPanelVisible(true); }} effective={effective} errors={errors} profile={profile} onToggle={setValue} editable={!parsed.error} topology={topology}
            onAddDirectory={() => updateTopology({ ...topology, haBackends: topology.haBackends + 1 })} />}
          {loading && <p>Loading environment…</p>}
        </section>
        {panelVisible ? <aside className="yaml-panel" aria-label="YAML configuration panel">
          <div className="panel-heading"><div><p className="eyebrow">ENVIRONMENT OVERRIDE</p><h2>Configuration</h2></div>
            <div className="panel-actions"><Button kind="ghost" size="sm" onClick={() => setPinned(!pinned)} aria-pressed={pinned}>{pinned ? 'Unpin' : 'Pin'}</Button>
              <Button kind="ghost" size="sm" onClick={() => setPanelVisible(false)} aria-label="Close configuration panel">Close</Button></div></div>
          <div className="panel-tabs" role="group" aria-label="YAML view">
            <button className={!rawView ? 'active' : ''} aria-pressed={!rawView} onClick={() => setRawView(false)}>Guided YAML</button>
            <button className={rawView ? 'active' : ''} aria-pressed={rawView} onClick={() => setRawView(true)}>Raw YAML</button>
          </div>
          <div className="panel-content">
            {parsed.error && <InlineNotification title="Invalid YAML" subtitle={parsed.error} kind="error" hideCloseButton lowContrast />}
            {rawView ? <><label htmlFor="raw-yaml" className="raw-label">Environment override YAML</label>
              <textarea id="raw-yaml" spellCheck="false" value={raw} onChange={event => setRaw(event.target.value)} />
              <p className="hint">Only this environment override is edited. Use Secret references, never credentials.</p></>
              : <><h3>{selectedComponent.name}</h3>
                {selectedComponent.note && <p className="component-note">{selectedComponent.note}</p>}
                {selected === 'directory' && workspace && <div className="topology-settings">
                  <h4>Directory topology target</h4>
                  <p className="hint">Stored in this browser for {environment}, not in Helm YAML. These settings do not deploy or configure replication or proxies. The profile resets to Minimal on reload.</p>
                  <p className="topology-count">Target backends: <strong>{profile === 'ha' ? topology.haBackends : 1}</strong></p>
                  {profile === 'ha' && <div className="topology-actions">
                    <Button kind="secondary" size="sm" disabled={topology.haBackends <= 2}
                      onClick={() => updateTopology({ ...topology, haBackends: topology.haBackends - 1 })}>Remove backend</Button>
                    <Button kind="secondary" size="sm" disabled={topology.haBackends >= maxTargetBackends}
                      onClick={() => updateTopology({ ...topology, haBackends: topology.haBackends + 1 })}>Add backend</Button>
                    <span>HA: 2–{maxTargetBackends} target backends</span>
                  </div>}
                  {profile === 'ha' && topology.haBackends > maxTargetBackends && <p className="hint">Previously saved target exceeds the new limit. Remove backends to return to the supported range.</p>}
                  <Toggle id="reporting-target" labelText="Reporting proxy target" labelA="Off" labelB="On" toggled={topology.reporting}
                    onToggle={checked => updateTopology({ ...topology, reporting: checked })} />
                  <p className="hint">Target routing prefers healthy backends not serving operational IVIG, with the operational backend as fallback. Diagram roles are illustrative and can change on failover. Routing and failover require verification.</p>
                </div>}
                <p className="hint">Values show their source. Editing creates an environment override.</p>
                {selectedComponent.fields.length === 0 && <p>No verified editable values for this component.</p>}
                {workspace && selectedComponent.fields.map(field => <Field key={field.path.join('/')} field={field} effective={effective}
                  override={parsed.value} config={workspace.config} defaults={workspace.defaults} disabled={Boolean(parsed.error)}
                  onChange={setValue} />)}
                <details open className="outline-section"><summary>Environment YAML outline</summary>
                  <p className="hint">Mapped values are selectable; other entries are preserved unchanged.</p>
                  <YamlOutline value={parsed.value} selected={selected} onSelect={setSelected} />
                </details>
              </>}
          </div>
          <div className="panel-footer"><span>{dirty ? 'Unsaved changes' : 'No unsaved changes'}</span>
            <Button kind="secondary" size="sm" disabled={!dirty || saving} onClick={() => {
              if (window.confirm('Discard all unsaved changes?')) { setRaw(workspace.raw); setNotice('Draft changes discarded.'); }
            }}>Discard</Button>
            <Button size="sm" disabled={!dirty || Boolean(parsed.error) || errorCount > 0 || saving} onClick={() => setSaveReview(true)}>Review & save</Button>
          </div>
        </aside> : <Button kind="secondary" onClick={() => setPanelVisible(true)}>Open configuration</Button>}
      </div>
    </main>
    <Modal open={Boolean(proposal)} modalHeading={`Preview ${proposal?.profile === 'ha' ? 'High availability' : 'Minimal'} proposal`}
      primaryButtonText="Apply to draft" secondaryButtonText="Cancel" onRequestClose={() => setProposal(null)}
      onRequestSubmit={() => { setValue(replicaPath, proposal.replicas); setProfile(proposal.profile); setProposal(null); }}>
      <p>Set <strong>services / isvgim / config / replicas</strong> from {String(get(effective, replicaPath) ?? 'not set')} to {proposal?.replicas}.</p>
      <p>Show {proposal?.profile === 'ha' ? topology.haBackends : 1} directory backend{proposal?.profile === 'ha' ? 's' : ''} as a local topology target; this does not change Helm directory configuration.</p>
      <p>This is a starting point, not an HA guarantee. Directory replication, proxy behavior, database availability, and TLS must be verified separately.</p>
    </Modal>
    <Modal open={saveReview} modalHeading="Review environment override" primaryButtonText={saving ? 'Saving…' : 'Save override'}
      secondaryButtonText="Cancel" onRequestClose={() => setSaveReview(false)} onRequestSubmit={save} primaryButtonDisabled={saving}>
      <p>Only the {environment} values file is saved. Review the previous and proposed YAML below; no deployment will occur.</p>
      <div className="review"><div><strong>Current</strong><pre>{workspace?.raw}</pre></div><div><strong>Proposed</strong><pre>{raw}</pre></div></div>
    </Modal>
  </Theme>;
}

createRoot(document.getElementById('root')).render(<App />);
