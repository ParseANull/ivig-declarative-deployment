# Helm Values Editor - Initial Scaffolding

An interactive web-based visual editor for managing IVIG Helm chart values across multiple environments with architectural diagram visualization, light/dark theming, and real-time YAML generation.

## Quick Start

### Installation

```bash
cd helm-values-editor
npm install
```

### Development

```bash
# Start development server (with auto-reload via nodemon)
npm run dev

# Or run directly
npm start
```

The editor will be available at `http://localhost:3000`

### Environment Configuration

Copy `.env.example` to `.env` and customize:

```bash
cp .env.example .env
```

**Configuration Variables**:
- `NODE_ENV` - Set to `development` or `production`
- `PORT` - Server port (default: 3000)
- `HOST` - Server host (default: localhost)
- `HELM_CHART_PATH` - Path to smarterkit Helm chart (default: `../smarterkit`)
- `LOG_LEVEL` - Logging level (default: `debug`)

## Architecture

### Backend (Node.js + Express)
- REST API for file I/O on `values-*.yaml` files
- Schema validation against product configuration catalog
- Multi-environment support (dev/test/prod)
- Automatic backup of files before writing

**Key Endpoints**:
- `GET /api/environments` - List available environments
- `GET /api/values/:env` - Load values for environment
- `POST /api/values/:env` - Save values for environment
- `GET /api/products` - Product metadata and relationships
- `POST /api/validate` - Validate values against schema

### Frontend (Vanilla JavaScript + CDN)
- **UI**: Carbon Design System CSS (CDN)
- **Diagram**: Cytoscape.js for architecture visualization
- **Theming**: Light/dark mode via CSS custom properties
- **SPA**: Single-page application with no build pipeline

**Main Modules**:
- `app.js` - Application orchestrator
- `diagram.js` - Cytoscape diagram rendering
- `editor.js` - Product value editor modal
- `api.js` - REST API client wrapper
- `theme.js` - Light/dark theme management

### Styling
- `styles/theme.css` - Light/dark theme variables
- `styles/layout.css` - Grid, flexbox, responsive layout
- `styles/components.css` - Component styling and overrides

## Features (MVP Phase 1)

### ✅ Implemented
- [x] Express server with file I/O for `values-*.yaml`
- [x] HTML SPA with Carbon Design System CDN
- [x] Cytoscape diagram (7 IVIG products + dependencies)
- [x] Product selection from sidebar or diagram
- [x] Modal editor for value editing
- [x] Light/dark theme toggle with localStorage persistence
- [x] Basic validation (type checking, required fields)
- [x] YAML preview in editor
- [x] Save changes to disk
- [x] Error handling and notifications
- [x] Environment selector (dev/test/prod)

### 🔄 In Progress
- [ ] Diagram node styling by configuration state
- [ ] Advanced validation with custom rules
- [ ] Export YAML and diagrams

### 📋 Planned (Phase 2+)
- [ ] Diff/promotion workflow (dev→test→prod)
- [ ] Git integration (commit changes, view history)
- [ ] Comparison view (side-by-side environments)
- [ ] Undo/redo for editing session
- [ ] Audit log (who changed what, when)
- [ ] Multi-user mode (authentication + RBAC)
- [ ] Advanced diagram interactions (dragging, collapsing)

## Project Structure

```
helm-values-editor/
├── DESIGN.md                      # Architecture and design document
├── server.js                      # Express API server
├── package.json                   # Dependencies
├── .env.example                   # Configuration template
├── .gitignore                     # Git ignore rules
├── public/                        # Frontend SPA assets
│   ├── index.html                # Main HTML entry point
│   ├── styles/
│   │   ├── theme.css             # Light/dark theme
│   │   ├── layout.css            # Responsive layout
│   │   └── components.css        # Component styling
│   ├── js/
│   │   ├── app.js                # Application orchestrator
│   │   ├── diagram.js            # Diagram rendering
│   │   ├── editor.js             # Editor modal
│   │   ├── api.js                # API client
│   │   └── theme.js              # Theme management
│   └── images/                   # SVG icons, logos
├── schemas/                       # JSON schemas
│   ├── product-config.json       # Product configuration schema
│   └── helm-values.json          # Helm values schema
├── docs/
│   ├── EDITOR-GUIDE.md           # User documentation
│   ├── API.md                    # REST API reference
│   ├── ARCHITECTURE.md           # Technical details
│   └── DEVELOPMENT.md            # Development guide
└── tests/
    ├── api.test.js               # Express endpoint tests
    └── schema.test.js            # Schema validation tests
```

## Diagram Visualization

The architecture diagram shows 7 IVIG products:

1. **IVIG / Liberty** (Compute) 🖥️ - Identity and Access Management
2. **IVD Server** (Directory) 📂 - LDAP Directory Storage
3. **IVD Proxy** (Directory) 🌐 - LDAP Access Control
4. **ISVDI** (Integration) 🔄 - Directory Integrator
5. **ISVART** (Integration) ✅ - Access Request & Approval
6. **Aurora PostgreSQL** (Storage) 🗄️ - Relational Database
7. **MQ** (Messaging) 📨 - Message Queue

**Color Coding**:
- Blue = Compute (IVIG)
- Purple = Directory (IVD)
- Orange = Integration (ISVDI, ISVART)
- Green = Storage (PostgreSQL)
- Dark Green = Messaging (MQ)

**Interactions**:
- **Click node** → Open editor modal for that product
- **Click diagram** → Deselect node
- **Hover node** → Highlight dependencies
- **Zoom/Pan** → Mouse wheel + drag

## Configuration Workflow

1. **Select Environment**: dev/test/prod dropdown at top
2. **Click Product**: Select from sidebar list or diagram
3. **Edit Values**: Form opens in modal with real-time YAML preview
4. **Validate**: Errors shown if values don't meet constraints
5. **Save**: Click "Save Changes" to write to disk
6. **Export**: Download YAML or diagram as PNG

## Validation Rules

Environment-specific constraints:
- **Dev**: Minimal requirements (1 replica, low resources)
- **Test**: Medium requirements (2 replicas, standard resources)
- **Prod**: Strict requirements (3+ replicas, high availability, TLS enabled)

Product dependencies:
- IVIG requires: IVD, PostgreSQL, MQ
- ISVDI requires: IVD, PostgreSQL, MQ
- ISVART requires: PostgreSQL
- IVD Proxy requires: IVD Server

## Security

**Current (MVP)**:
- File I/O on local disk only
- No authentication (single-user, local development)
- No secrets in edited values
- No network exposure (localhost only)

**Future (Phase 2+)**:
- OAuth2 authentication
- Role-based access control (RBAC)
- Audit logging
- TLS for network communication
- Secret management integration

## Development

### Running Tests

```bash
npm test
```

### Building & Deployment (Phase 2+)

```bash
# Production build (future)
npm run build

# Docker deployment (future)
docker build -t helm-values-editor .
docker run -p 3000:3000 -v $(pwd)/smarterkit:/app/smarterkit helm-values-editor
```

## Documentation

- [DESIGN.md](./DESIGN.md) - Architecture, tech stack, phases
- [docs/EDITOR-GUIDE.md](./docs/EDITOR-GUIDE.md) - User guide (TBD)
- [docs/API.md](./docs/API.md) - REST API reference (TBD)
- [docs/DEVELOPMENT.md](./docs/DEVELOPMENT.md) - Development guide (TBD)

## Contributing

This is an internal IVIG tool. Contributions follow the main project's CONTRIBUTING guidelines.

## Related Documentation

- [../ARCHITECTURE.md](../ARCHITECTURE.md) - IVIG project architecture
- [../docs/PRODUCT-CONFIGURATION-CATALOG.md](../docs/PRODUCT-CONFIGURATION-CATALOG.md) - Configuration reference
- [../docs/HELM-VALUES-REFERENCE.md](../docs/HELM-VALUES-REFERENCE.md) - Helm parameters

## Troubleshooting

### "No environments found" error

The editor expects `values-dev.yaml`, `values-test.yaml`, and/or `values-prod.yaml` in `smarterkit/values/`.

Check:
```bash
ls -la ../smarterkit/values/values-*.yaml
```

If missing, create empty files:
```bash
touch ../smarterkit/values/values-dev.yaml
touch ../smarterkit/values/values-test.yaml
touch ../smarterkit/values/values-prod.yaml
```

### Port already in use

Change the port in `.env`:
```bash
PORT=3001
```

### Diagram not loading

Open browser console (F12) and check for errors. Verify Cytoscape CDN is loading:
```javascript
console.log(cytoscape) // Should not be undefined
```

### Theme not persisting

Check localStorage is enabled in browser. Some browsers restrict localStorage in private/incognito mode.

## License

Apache 2.0 (same as main IVIG project)

