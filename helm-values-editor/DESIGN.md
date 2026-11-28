# Helm Values Editor - Design Document

> Historical prototype design; see [README.md](./README.md) for the current editor.

**Purpose**: A Node.js-based interactive visual editor for managing IVIG Helm chart values across multiple environments (dev, test, prod) with architectural diagram visualization, light/dark theming, and real-time YAML generation.

**Target Users**: Platform engineers, Kubernetes administrators, SREs familiar with IVIG deployment.

## Architecture Overview

### Technology Stack

**Backend**:
- **Node.js + Express.js**: Lightweight REST API for file I/O and validation
- **File I/O**: Direct read/write of `values-*.yaml` on disk
- **Validation**: JSON Schema validation against product configuration catalog
- **Port**: 3000 (configurable via `.env`)

**Frontend**:
- **UI**: Vanilla JavaScript + Carbon Design System CSS (CDN)
- **Diagram**: Cytoscape.js (lightweight, CDN-available)
- **HTTP Client**: Fetch API
- **Theming**: CSS custom properties (light/dark via localStorage)
- **Build**: No build pipeline required - all libraries via CDN

**Why This Stack?**
- ✅ No npm build/bundler needed (single `node server.js` to run)
- ✅ Direct file I/O on disk (read/write values-*.yaml directly)
- ✅ All UI libraries via CDN (fast iteration, no node_modules bloat)
- ✅ Familiar to Kubernetes-focused engineers
- ✅ Single-page application (SPA) architecture
- ✅ Responsive design via Carbon Grid System

### Project Structure

```
helm-values-editor/
├── server.js                      # Express API server
├── package.json                   # Minimal dependencies (Express, dotenv)
├── .env.example                   # Environment configuration template
├── .gitignore                     # Version control ignore rules
├── public/                        # Frontend assets (served by Express)
│   ├── index.html                # Main SPA entry point
│   ├── styles/
│   │   ├── theme.css             # Light/dark theme custom properties
│   │   ├── layout.css            # Grid, flexbox, responsive layout
│   │   └── components.css        # Component-specific overrides
│   ├── js/
│   │   ├── app.js                # Application initialization
│   │   ├── diagram.js            # Cytoscape diagram rendering
│   │   ├── editor.js             # Value editor modal/form
│   │   ├── theme.js              # Theme toggle logic
│   │   └── api.js                # REST API client wrapper
│   └── images/                   # SVG icons, logos
├── schemas/
│   ├── product-config.json       # JSON Schema for validation
│   └── helm-values.json          # Helm values structure schema
├── docs/
│   ├── EDITOR-GUIDE.md           # User documentation
│   ├── API.md                    # REST API reference
│   ├── ARCHITECTURE.md           # Technical architecture details
│   └── DEVELOPMENT.md            # Development/contribution guide
└── tests/
    ├── api.test.js               # Express endpoint tests
    └── schema.test.js            # Schema validation tests
```

## REST API Endpoints

### Environment Management

```http
GET /api/environments
Returns: { environments: ["dev", "test", "prod"] }
```

### Values Operations

```http
GET /api/values/:env
Returns: YAML content parsed as JSON object

POST /api/values/:env
Body: { yaml: "..." }
Returns: { success: true, saved: true, file: "values-{env}.yaml" }

GET /api/values/:env/diff
Returns: Diff between env and next promotion target (test→prod, dev→test)
```

### Schema & Validation

```http
GET /api/schemas/product-config
Returns: JSON Schema for validation

POST /api/validate
Body: { values: {...}, environment: "prod" }
Returns: { valid: true/false, errors: [...] }
```

### Product Metadata

```http
GET /api/products
Returns: [
  { id: "ivig", name: "IVIG / Liberty", category: "compute", ... },
  { id: "ivd-server", name: "Directory Server", category: "directory", ... },
  ...
]

GET /api/products/:id
Returns: Product details, configuration options, documentation links
```

## Frontend Architecture

### Single-Page Application (SPA)

**Main Views**:

1. **Architecture Diagram** (default view)
   - 7 product nodes (IVIG, IVD-Server, IVD-Proxy, ISVDI, ISVART, Aurora PostgreSQL, MQ)
   - Dependency edges (which products depend on which others)
   - Node colors by category (compute, directory, storage, messaging)
   - Click node → open property editor modal
   - Hover → show preview of configured values

2. **Property Editor Modal**
   - Form for editing component configuration
   - Input validation in real-time (against schema)
   - Preview YAML changes before saving
   - Cancel/Save buttons

3. **Environment Selector**
   - Dropdown: dev / test / prod
   - Reload diagram when switched
   - Highlight production-only constraints

4. **Theme Toggle**
   - Light/Dark toggle button (top-right)
   - Persists to localStorage
   - Affects both Carbon CSS and custom theme variables

5. **Export Panel**
   - Download current environment as YAML
   - Copy to clipboard
   - Write back to disk (via API)

### Diagram Logic (Cytoscape)

**Product Nodes**:
- IVIG (Compute) - depends on IVD, PostgreSQL, MQ
- IVD Server (Directory) - no dependencies
- IVD Proxy (Directory) - depends on IVD Server
- ISVDI (Integration) - depends on IVD, PostgreSQL, MQ
- ISVART (Integration) - depends on PostgreSQL
- Aurora PostgreSQL (Storage) - no dependencies
- MQ (Messaging) - no dependencies

**Edge Styling**:
- Solid line = hard dependency
- Dashed line = optional dependency
- Color by criticality (red = prod-critical, blue = optional)

**Interactions**:
- Click node → open editor modal
- Drag to arrange (optional, can disable if too complex)
- Zoom/pan via mouse wheel
- Double-click to collapse/expand dependencies

## Configuration Workflow

### Edit Values for Environment

1. User selects environment (dev/test/prod)
2. Diagram loads, shows current values
3. Click product node
4. Modal opens with form for that product's configuration
5. User edits fields (input validation on-the-fly)
6. User previews resulting YAML changes
7. Click "Save" → API call to update values-{env}.yaml
8. Diagram refreshes to show new values

### Validation Rules

- **Environment-specific**: Prod values have stricter constraints than dev
- **Inter-product**: Some configurations depend on other products (e.g., ISVDI requires PostgreSQL)
- **Schema-based**: Each property has type, min/max, enum constraints from PRODUCT-CONFIGURATION-CATALOG.md
- **Custom validators**: Business logic for complex rules (e.g., replica counts, TLS requirements)

### Export & Promotion

**Export Current Environment**:
- Download YAML file to local disk
- Copy to clipboard
- Share with team

**Promotion Workflow** (Phase 2+):
- Compare dev → test → prod
- Highlight differences
- Suggest sensible defaults for promotion
- Validate test/prod configuration constraints

## Data Model

### Products

```json
{
  "id": "ivig",
  "name": "IVIG / WebSphere Liberty",
  "category": "compute",
  "dependencies": ["ivd-server", "postgresql", "mq"],
  "properties": {
    "replicas": {
      "type": "integer",
      "default": 2,
      "min": 1,
      "max": 10,
      "environment_overrides": {
        "prod": { "min": 3 }
      }
    },
    "resources": {
      "type": "object",
      "properties": {
        "cpu": { "type": "string", "default": "2000m" },
        "memory": { "type": "string", "default": "2Gi" }
      }
    }
  }
}
```

### Values File Structure

```yaml
# values-dev.yaml
ivig:
  replicas: 2
  resources:
    cpu: 1000m
    memory: 1Gi
  tls:
    enabled: false

ivd:
  server:
    replicas: 1
  proxy:
    replicas: 1

postgresql:
  replicas: 1
  external: false

# ... etc
```

## Phase 1: MVP Features

**Scope**: Core diagram + single-node editing + light/dark theme

1. ✅ Express server with file I/O
2. ✅ HTML UI with Carbon CSS CDN
3. ✅ Cytoscape diagram (7 products + edges)
4. ✅ Click node → modal editor
5. ✅ Light/dark theme toggle
6. ✅ Basic validation (required fields, type checking)
7. ✅ Save values to disk
8. ✅ YAML preview

**Timeline**: ~1-2 weeks (working part-time)

## Phase 2: Advanced Features (Future)

- Diff/promotion workflow (dev→test→prod)
- Advanced validation with custom rules
- Comparison view (side-by-side environments)
- Undo/redo for editing session
- Git integration (commit changes, view history)
- Audit log (who changed what, when)
- Multi-user mode (if running in team environment)

## Security Considerations

**Current (MVP)**:
- File I/O on local disk only (read/write values-*.yaml)
- No authentication required (assumes single-user, local development)
- No secrets in edited values (use Kubernetes Secrets separately)
- No network exposure (localhost:3000 only)

**Production (Phase 2+)**:
- Add authentication (OAuth2, API keys)
- Audit log all changes
- Role-based access control (RBAC) per environment
- Never expose secrets in responses
- Validate against active Kubernetes cluster
- TLS for network communication

## Development Workflow

1. Run server: `npm start` (starts on localhost:3000)
2. Open browser: http://localhost:3000
3. Select environment (dev/test/prod)
4. Click product to edit
5. Make changes, preview, save
6. Inspect updated values-*.yaml in editor

**Without Build Pipeline**:
- Edit HTML/CSS/JS → reload browser (F5)
- Express auto-reload on server.js change (via nodemon)
- CSS changes appear immediately (CDN libraries)

## Success Criteria

- ✅ User can visualize all 7 products in architectural diagram
- ✅ User can click product and edit its values
- ✅ Changes are validated and saved to values-*.yaml
- ✅ Light/dark theme toggle works without page reload
- ✅ All UI uses Carbon Design System components
- ✅ No build pipeline or npm install needed beyond Express
- ✅ Runs on Node.js 18+ with minimal dependencies
- ✅ Documentation covers all workflows

## References

- [Carbon Design System](https://carbondesignsystem.com/) - UI components and tokens
- [Cytoscape.js](https://js.cytoscape.org/) - Diagram rendering
- [Express.js](https://expressjs.com/) - REST API framework
- [IVIG ARCHITECTURE.md](../ARCHITECTURE.md) - Product relationships
- [PRODUCT-CONFIGURATION-CATALOG.md](../docs/PRODUCT-CONFIGURATION-CATALOG.md) - Configuration reference
- [HELM-VALUES-REFERENCE.md](../docs/HELM-VALUES-REFERENCE.md) - Helm parameters

