# Helm Values Editor - Feature Branch Summary

> Historical prototype summary; see [README.md](./README.md) for the current editor.

**Branch**: `feature/helm-values-editor`

**Commit**: 17bde07 (Initial scaffolding)

**Purpose**: Interactive visual editor for managing IVIG Helm values with architectural diagram, light/dark theming, and real-time YAML generation.

## Decisions Made

### Tech Stack (Pragmatic Choices)

1. **Backend: Node.js + Express.js**
   - Lightweight, single-process model
   - Direct file I/O on `values-*.yaml` on disk
   - JSON Schema validation
   - Minimal dependencies (Express, dotenv, js-yaml)
   - No build pipeline required

2. **Frontend: Vanilla JavaScript + CDN Libraries**
   - Carbon Design System CSS (CDN)
   - Cytoscape.js for architecture diagram (lighter than mxGraph)
   - Fetch API for HTTP (native browser)
   - CSS custom properties for theming (no JavaScript needed)
   - No webpack/babel/build step needed
   - Reload browser → see changes immediately

3. **Why No Build Pipeline?**
   - Reduces complexity and setup time
   - Target users (platform engineers) familiar with YAML and servers, not npm
   - CDN libraries well-optimized
   - Single `node server.js` to run
   - Faster iteration during development
   - Future phase can add build tooling if needed

### Architecture

**Layered Design**:
1. Backend (Express) - file I/O, validation, metadata
2. API (REST) - clean contract between backend and frontend
3. Frontend (SPA) - all logic in browser, no page reloads
4. Styling (CSS custom properties) - easy light/dark theme toggle

**Single-Page Application (SPA)**:
- Main view: Architecture diagram (7 products + relationships)
- Interaction: Click product → editor modal opens
- Forms: Real-time validation + YAML preview
- Notifications: Toast for success/error/warning

**No Build Pipeline Benefits**:
- CSS/JS changes → reload browser, see instantly
- Server changes → restart server (`node server.js`)
- No `npm run build` before testing
- Smaller learning curve for contributors

### Product Diagram

7 IVIG products with dependencies:
- **IVIG** (Compute, blue) → depends on IVD, PostgreSQL, MQ
- **IVD Server** (Directory, purple) → no dependencies
- **IVD Proxy** (Directory, purple) → depends on IVD Server
- **ISVDI** (Integration, orange) → depends on IVD, PostgreSQL, MQ
- **ISVART** (Integration, orange) → depends on PostgreSQL
- **Aurora PostgreSQL** (Storage, green) → no dependencies
- **MQ** (Messaging, dark green) → no dependencies

**Visual Encoding**:
- Node size: Configurable complexity
- Node color: Product category (compute, directory, integration, storage, messaging)
- Edge type: Solid = hard dependency, dashed = optional (future)
- Edge color: Black = normal, red = production-critical (future)

### File Organization

```
helm-values-editor/
├── DESIGN.md              ← Architecture doc (target features, phases, security)
├── README.md              ← Quick-start guide
├── server.js              ← Express API (single file, ~400 lines)
├── package.json           ← Minimal dependencies
├── .env.example           ← Configuration template
├── public/
│   ├── index.html         ← SPA entry point
│   ├── styles/
│   │   ├── theme.css      ← Light/dark CSS variables
│   │   ├── layout.css     ← Grid/flexbox/responsive
│   │   └── components.css ← Component styling
│   └── js/
│       ├── theme.js       ← Theme toggle + localStorage
│       ├── api.js         ← REST API client wrapper
│       ├── diagram.js     ← Cytoscape diagram logic
│       ├── editor.js      ← Modal form + YAML generation
│       └── app.js         ← Orchestrator + event handling
└── schemas/               ← JSON schemas (future)
```

**Code Organization**:
- Each `.js` file is a focused class (Theme, Api, Diagram, Editor, App)
- Event-driven architecture (nodes emit to App, App coordinates updates)
- CSS organized by layer (theme variables, layout, component overrides)
- No build artifacts in repo (only source files)

### Validation Strategy

**Schema-Based**:
- Each product has property constraints (type, min/max, required)
- Environment-specific overrides (dev=loose, prod=strict)
- Derived from PRODUCT-CONFIGURATION-CATALOG.md

**Validation Timing**:
- Real-time in editor form (optional fields highlight)
- On save: POST to `/api/validate` before writing file
- Server-side: Always validate before writing to disk

**Error Handling**:
- Form-level: Show error messages next to field
- API-level: Toast notification with error details
- File I/O: Automatic backup before write, logged to console

### Light/Dark Theme

**Implementation**:
- CSS custom properties define all colors (light defaults)
- `html[data-theme="dark"]` overrides variables
- LocalStorage persists user preference
- System preference fallback (prefers-color-scheme media query)
- Smooth transitions between themes (0.3s)

**Coverage**:
- All UI elements use theme variables
- Carbon CSS components override for dark mode
- Cytoscape diagram nodes update on theme change
- Scroll bars themed (dark backgrounds, light thumbs)

**Customization**:
- Edit theme.css to change colors
- No JavaScript needed to tweak theme (pure CSS)
- Supports future multi-brand themes

## Implementation Status

### ✅ Completed (Scaffolding)

1. **Project Structure**
   - [x] Directory layout created
   - [x] package.json with minimal dependencies
   - [x] .env.example configuration template
   - [x] .gitignore for node_modules, .env, etc

2. **Backend (server.js)**
   - [x] Express server on port 3000
   - [x] /api/environments - list dev/test/prod
   - [x] /api/values/:env - read YAML
   - [x] /api/values/:env POST - save YAML + backup
   - [x] /api/products - product metadata (7 products)
   - [x] /api/products/:id - product schema
   - [x] /api/validate - basic validation (replicas, deps)
   - [x] /api/schemas/product-config - schema endpoint
   - [x] Static file serving (public/)
   - [x] Error handling + logging

3. **Frontend (index.html)**
   - [x] SPA entry point with Carbon CDN
   - [x] Header with title + controls
   - [x] Environment selector dropdown
   - [x] Theme toggle button (light/dark)
   - [x] Sidebar with products list
   - [x] Diagram container for Cytoscape
   - [x] Editor modal with form + YAML preview
   - [x] Notification toast for messages

4. **Styling (CSS)**
   - [x] theme.css - light/dark variables + transitions
   - [x] layout.css - grid/flexbox/responsive/mobile
   - [x] components.css - Carbon overrides, Cytoscape styling, button/input/modal

5. **JavaScript Modules**
   - [x] theme.js - toggle + localStorage + system preference
   - [x] api.js - REST client wrapper for all endpoints
   - [x] diagram.js - Cytoscape initialization, nodes, edges, events
   - [x] editor.js - form generation, validation display, YAML generation
   - [x] app.js - orchestrator, event coordination, error handling

6. **Documentation**
   - [x] DESIGN.md - 400+ line architecture + phases document
   - [x] README.md - quick-start, features, structure, troubleshooting
   - [x] Code comments in all JS files
   - [x] CSS comments explaining sections

### 🔄 In Progress

1. **Installation**
   - [ ] `npm install` to verify dependencies resolve

2. **Testing**
   - [ ] File I/O: Create test values-*.yaml files
   - [ ] API: Verify endpoints return correct data
   - [ ] Frontend: Diagram renders, theme toggles, editor saves

3. **Integration with smarterkit**
   - [ ] Point HELM_CHART_PATH to ../smarterkit
   - [ ] Load actual values-dev.yaml/test/prod
   - [ ] Verify diagram populates from /api/products

### 📋 Phase 2: Advanced Features (Future)

1. **Validation Enhancements**
   - [ ] Load schema from PRODUCT-CONFIGURATION-CATALOG.md
   - [ ] Advanced rules (inter-product dependencies, TLS requirements)
   - [ ] Environment-specific constraints (prod > test > dev)
   - [ ] Custom validators (Kubernetes resource limits, DNS names, etc)

2. **Diagram Interactions**
   - [ ] Drag nodes to arrange
   - [ ] Double-click to collapse/expand dependencies
   - [ ] Hover to show preview of product values
   - [ ] Right-click context menu (edit, export, compare)
   - [ ] Keyboard shortcuts (delete, rename, etc)

3. **Promotion Workflow**
   - [ ] dev → test → prod progression
   - [ ] Side-by-side diff viewer
   - [ ] "Promote" button copies values with validation
   - [ ] Deployment checks before prod save

4. **Git Integration**
   - [ ] Commit changes with message
   - [ ] View history of values-*.yaml
   - [ ] Rollback to previous commits
   - [ ] Show git diff before save

5. **Audit & Multi-User**
   - [ ] Audit log (who changed what, when)
   - [ ] Authentication (OAuth2, LDAP)
   - [ ] Role-based access (viewer, editor, admin)
   - [ ] Locking/concurrent edit prevention

6. **Performance & Scaling**
   - [ ] Lazy-load diagram for large environments
   - [ ] Cache product metadata
   - [ ] Database for audit log (PostgreSQL)
   - [ ] Multi-instance deployment with shared storage

## Next Steps

**Immediate (This Session)**:
1. Install npm dependencies
2. Test server startup and endpoints
3. Create sample values-*.yaml files in smarterkit/values/
4. Load diagram in browser
5. Test theme toggle
6. Test product selection and editor modal

**Short-term (Next Session)**:
1. Wire up actual smarterkit values-*.yaml files
2. Implement form validation from PRODUCT-CONFIGURATION-CATALOG.md
3. Test save → update files on disk
4. Add more product schemas
5. Create user guide (docs/EDITOR-GUIDE.md)

**Medium-term (Phase 2)**:
1. Add diff/promotion workflow
2. Git integration
3. Advanced diagram interactions
4. Audit logging

## References

- [../ARCHITECTURE.md](../ARCHITECTURE.md) - IVIG project target architecture
- [../docs/PRODUCT-CONFIGURATION-CATALOG.md](../docs/PRODUCT-CONFIGURATION-CATALOG.md) - Configuration inventory
- [../docs/HELM-VALUES-REFERENCE.md](../docs/HELM-VALUES-REFERENCE.md) - Helm parameters reference
- [Carbon Design System](https://carbondesignsystem.com/) - UI kit
- [Cytoscape.js](https://js.cytoscape.org/) - Diagram library
- [Express.js](https://expressjs.com/) - REST framework

## Questions for Future Sessions

1. Should the editor support Git workflows (commit, branch, PR)?
2. Should we add authentication/RBAC in Phase 2 or keep single-user?
3. Should diagram support drag-to-arrange or keep fixed layout?
4. Should we add comparison view (side-by-side environments)?
5. Should values be validated against active Kubernetes cluster?
6. Should we support "dry-run" before saving (helm lint)?

