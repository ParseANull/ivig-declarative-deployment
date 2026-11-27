# Interactive Diagram-Configuration Bindings

## Overview

The Helm Values Editor now features **hybrid bidirectional binding** between the architecture diagram and configuration form. Changes to configuration values are reflected visually in the diagram in real-time, while diagram interactions provide shortcuts to the configuration editor.

## Architecture

### Components

1. **diagram-bindings.js** - Core binding logic
   - Tracks component configuration state
   - Updates diagram visuals based on config completeness
   - Manages swimlane visibility
   - Provides context menus for quick edits

2. **editor.js** - Enhanced with event emission
   - `configChanged` event - Fires when form values change
   - `profileChanged` event - Fires when switching Minimal ↔ HA
   - `formUpdated` event - Fires for specific component changes

3. **app.js** - Orchestration
   - Initializes `DiagramBindings` after diagram loads
   - Passes configuration values to bindings
   - Coordinates between diagram, editor, and values

## Visual Feedback States

### Node Border Styling

```
✅ COMPLETE (Green Border)
   └─ All required fields configured for the current profile
   └─ Border: 3px solid #24A148

⚠️ PENDING (Yellow Border with Pulse)
   └─ Some required fields configured
   └─ Border: 2px solid #FFB81C
   └─ Animated pulse effect

❌ MISSING (Red Border)
   └─ One or more required fields are missing
   └─ Border: 2px solid #DA1E28
   └─ Small '!' indicator in top-right

⊘ NOT APPLICABLE (Grayed Out)
   └─ Component not applicable for current profile level
   └─ Opacity: 0.4
   └─ Dashed border to indicate inactive state
```

### Badges

Nodes display badges showing:
- **Replica Count**: "3x" for 3 replicas
- **HA Status**: "HA" badge when HA features enabled
- **Completeness %**: Percentage of configured fields

Example: A node with "3x | HA" badge indicates 3 replicas with HA enabled.

## Swimlane Visibility

Swimlanes dynamically show/hide based on configuration profile:

**Minimal Profile**
- Shows core components: IVIG, IVD, PostgreSQL
- Hides: Proxy, Integrator (optional)
- Grays out advanced fields

**HA Profile**
- Shows all components
- Displays HA-specific fields: failover, consistency, replication
- Shows monitoring, backup, and multi-AZ options

## Event Flow

### Configuration → Diagram

```
User edits form input
         ↓
Editor.updateYamlPreview() fires
         ↓
'configChanged' event emitted
         ↓
DiagramBindings.onConfigChanged()
         ↓
updateAllComponentVisuals()
         ↓
Diagram nodes update borders, badges, opacity
```

### Profile Change → Diagram

```
User clicks "Minimal" or "HA" pill
         ↓
Editor.setConfigLevel(level) fires
         ↓
'profileChanged' event emitted
         ↓
DiagramBindings.onProfileChanged()
         ↓
updateSwimlaneVisibility()
updateAllComponentVisuals()
         ↓
Components applicable to profile show (opacity 1.0)
Components not applicable dim (opacity 0.4)
```

### Diagram → Editor

```
User right-clicks diagram node
         ↓
showContextMenu() displays options
         ↓
Options:
  - Edit Configuration → Opens editor form
  - Toggle HA Features → Shows HA feature dialog
  - View Status → Displays completeness info
```

## Right-Click Context Menu

When you right-click on a diagram node, a context menu appears with:

### **✎ Edit Configuration**
Opens the editor panel for that component with its form populated.

### **⚡ Toggle HA Features**
Shows available HA features for the component:
- IVIG: affinity, backup, tls
- IVD: replication, backend, monitoring
- PostgreSQL: multiaz, backup, monitoring

### **ⓘ View Status**
Displays component status:
- Applicable for current profile (✓ or ✗)
- Configuration completeness percentage
- List of missing required fields

## Component Completeness Logic

### Required Fields by Profile

**MINIMAL Configuration**

| Component | Required Fields |
|-----------|-----------------|
| IVIG | replicas, resources |
| IVD | server.replicas, proxy.replicas |
| Proxy | replicas, routing |
| PostgreSQL | external, storage |
| Integrator | enabled, schedule |
| MQ | enabled |
| Auth | policies |

**HA Configuration**

| Component | Additional Required Fields |
|-----------|---------------------------|
| IVIG | + tls, affinity, backup |
| IVD | + server.backend, proxy.ha, replication |
| Proxy | + failover, consistency, monitoring |
| PostgreSQL | + backup, monitoring, multiaz |
| Integrator | + parallelism, retry, audit |
| MQ | + replicas, persistence, monitoring |
| Auth | + mfa, audit, backup |

## Usage Examples

### Example 1: Monitoring Configuration Completeness

1. Click on "IVIG / WebSphere Liberty" in the sidebar
2. Enter values: replicas=3, resources=medium
3. Watch the IVIG node border **turn green** (complete for minimal)
4. Click "HA" pill
5. See the IVIG node border **turn yellow** (incomplete for HA - missing tls, affinity, backup)
6. Fill in those fields - border becomes **green** again

### Example 2: Switching Configuration Levels

1. All applicable components show at **100% opacity**
2. Click "HA" profile pill
3. All components still visible
4. Click "Minimal" profile pill
5. Advanced components (Proxy, Integrator) fade to **40% opacity**
6. Their swimlanes gray out in the editor panel

### Example 3: Quick Navigation from Diagram

1. Right-click on "Amazon Aurora PostgreSQL" node
2. Click "View Status" to see:
   - ✓ Applicable for "minimal" profile
   - 50% Complete
   - Missing: backup, monitoring, multiaz
3. Click "Edit Configuration" to jump to form
4. Fill in missing fields
5. Watch node badge update in real-time

## Technical Details

### DiagramBindings Class

```javascript
new DiagramBindings(diagramInstance, editorPanel)
  .initialize()
```

**Methods:**
- `onConfigChanged(config)` - Handle form value changes
- `onProfileChanged(level)` - Handle profile switching
- `updateDiagramForComponent(productId, values)` - Update single component
- `updateAllComponentVisuals()` - Refresh all nodes
- `updateNodeVisuals(productId, values)` - Update node styling
- `updateNodeBadges(productId, values)` - Update badges
- `getComponentCompleteness(productId, values)` - Calculate %complete
- `isComponentApplicable(productId)` - Check if in current profile
- `showContextMenu(nodeId, event)` - Display right-click menu

### CSS Classes

```css
.cy-node.complete        /* Green border, ✓ indicator */
.cy-node.pending         /* Yellow border, pulsing */
.cy-node.missing         /* Red border, ! indicator */
.cy-node.not-applicable  /* Grayed out, dashed border */

.swimlane.not-applicable /* Dimmed swimlane section */

.context-menu            /* Right-click menu styling */
.context-menu-item       /* Individual menu items */

.node-badge              /* Replica count, HA status */
.completeness-indicator  /* Progress bar display */
```

### Events Dispatched

```javascript
// Configuration changes
document.dispatchEvent(new CustomEvent('configChanged', {
  detail: { productId, values, level }
}));

// Profile changes (Minimal ↔ HA)
document.dispatchEvent(new CustomEvent('profileChanged', {
  detail: { level, productId }
}));

// Individual component form updates
document.dispatchEvent(new CustomEvent('formUpdated', {
  detail: { productId, values }
}));
```

## Performance Considerations

- Visual updates are debounced on form input
- Diagram refresh is throttled on window resize
- Context menus are created on-demand and destroyed after selection
- Swimlane visibility uses CSS opacity (GPU-accelerated)
- Node state calculations are memoized where possible

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Esc | Close editor panel |
| Ctrl+S / Cmd+S | Save changes (when panel open) |

## Browser Compatibility

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Uses CSS Grid, Flexbox, Custom Events (all well-supported)
- Cytoscape.js handles rendering optimizations

## Future Enhancements

Potential additions to diagram-configuration binding:

- [ ] Drag-and-drop to edit replica counts
- [ ] Double-click nodes to inline-edit simple fields
- [ ] Visualize data flow between components based on config
- [ ] Show configuration dependency chains
- [ ] Export configuration as architecture diagram (PNG/SVG)
- [ ] Timeline view of configuration changes
- [ ] A/B comparison between configurations
- [ ] Collaborative editing with real-time sync
