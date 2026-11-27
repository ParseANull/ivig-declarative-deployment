/**
 * Diagram Bindings - Configuration ↔ Diagram Reactivity
 * 
 * Bridges configuration changes to visual diagram updates:
 * - Node styling reflects config completeness
 * - Swimlanes show component applicability
 * - Badges display replica counts, HA status
 * - Events flow both directions: form → diagram, diagram → form
 */

class DiagramBindings {
  constructor(diagramInstance, editorPanel) {
    this.diagram = diagramInstance;
    this.editor = editorPanel;
    this.componentStates = new Map(); // Track config state per component
    this.configLevel = 'minimal';
    this.currentValues = null;
  }

  /**
   * Initialize bidirectional binding
   * Connect configuration changes to diagram updates
   */
  initialize() {
    // Listen for form changes
    document.addEventListener('configChanged', (e) => {
      this.onConfigChanged(e.detail);
    });

    // Listen for profile changes (Minimal/HA)
    document.addEventListener('profileChanged', (e) => {
      this.onProfileChanged(e.detail.level);
    });

    // Listen for editor form updates
    document.addEventListener('formUpdated', (e) => {
      this.updateDiagramForComponent(e.detail.productId, e.detail.values);
    });

    // Add right-click context menu for quick edits
    if (this.diagram.cy) {
      this.diagram.cy.on('cxttap', 'node', (evt) => {
        this.showContextMenu(evt.target.id(), evt.originalEvent);
      });
    }
  }

  /**
   * Update diagram when configuration changes
   */
  async onConfigChanged(config) {
    this.currentValues = config.values;
    this.updateAllComponentVisuals();
  }

  /**
   * Update diagram when profile changes (Minimal ↔ HA)
   */
  async onProfileChanged(level) {
    this.configLevel = level;
    this.updateSwimlaneVisibility();
    this.updateAllComponentVisuals();
  }

  /**
   * Update visuals for a specific component based on its configuration
   */
  updateDiagramForComponent(productId, values) {
    if (!this.diagram.cy) return;

    const node = this.diagram.cy.$(`#${productId}`);
    if (!node.empty()) {
      this.updateNodeVisuals(productId, values);
      this.updateNodeBadges(productId, values);
      this.updateNodeCompleteness(productId, values);
    }
  }

  /**
   * Update all component visuals based on current configuration
   */
  updateAllComponentVisuals() {
    if (!this.diagram.cy || !this.currentValues) return;

    this.diagram.products.forEach(product => {
      const productValues = this.currentValues[product.id] || {};
      this.updateNodeVisuals(product.id, productValues);
      this.updateNodeBadges(product.id, productValues);
      this.updateNodeCompleteness(product.id, productValues);
    });
  }

  /**
   * Update node visual styling based on configuration state
   * - Green border: fully configured
   * - Yellow border: partially configured
   * - Red border: missing required fields
   * - Gray opacity: not applicable for this profile
   */
  updateNodeVisuals(productId, values) {
    if (!this.diagram.cy) return;

    const node = this.diagram.cy.$(`#${productId}`);
    if (node.empty()) return;

    const completeness = this.getComponentCompleteness(productId, values);
    const isApplicable = this.isComponentApplicable(productId);

    // Clear existing state classes
    node.removeClass('complete pending missing not-applicable');

    if (!isApplicable) {
      node.addClass('not-applicable');
      node.style('opacity', 0.4);
    } else {
      node.style('opacity', 1);

      if (completeness.isComplete) {
        node.addClass('complete');
      } else if (completeness.hasSome) {
        node.addClass('pending');
      } else {
        node.addClass('missing');
      }
    }
  }

  /**
   * Add badges to nodes showing configuration state
   * - Replica count badges
   * - HA status badge
   * - Config level indicator
   */
  updateNodeBadges(productId, values) {
    if (!this.diagram.cy) return;

    const node = this.diagram.cy.$(`#${productId}`);
    if (node.empty()) return;

    let badges = [];

    // Add replica count badge
    if (values.replicas) {
      badges.push(`${values.replicas}x`);
    }

    // Add HA badge
    if (this.configLevel === 'ha' && this.isComponentInHA(productId)) {
      badges.push('HA');
    }

    // Store badges in node data for styling
    node.data('badges', badges.join(' | '));
  }

  /**
   * Calculate component configuration completeness
   * Returns { isComplete, hasSome, missingFields }
   */
  getComponentCompleteness(productId, values) {
    const requiredFields = this.getRequiredFields(productId);
    const providedFields = Object.keys(values).filter(key => values[key]);

    const missing = requiredFields.filter(field => !providedFields.includes(field));
    const hasSome = providedFields.length > 0;
    const isComplete = missing.length === 0;

    return { isComplete, hasSome, missingFields: missing };
  }

  /**
   * Update node's completeness indicator
   * This can be used for styling percentage-fills or progress indicators
   */
  updateNodeCompleteness(productId, values) {
    if (!this.diagram.cy) return;

    const node = this.diagram.cy.$(`#${productId}`);
    if (node.empty()) return;

    const completeness = this.getComponentCompleteness(productId, values);
    const requiredFields = this.getRequiredFields(productId);
    const percentage = requiredFields.length > 0 
      ? Math.round(((requiredFields.length - completeness.missingFields.length) / requiredFields.length) * 100)
      : 100;

    node.data('completeness', percentage);
  }

  /**
   * Update swimlane visibility based on profile and configuration
   * Gray out components not applicable for the current profile
   */
  updateSwimlaneVisibility() {
    if (!this.diagram.cy) return;

    this.diagram.products.forEach(product => {
      const isApplicable = this.isComponentApplicable(product.id);
      const node = this.diagram.cy.$(`#${product.id}`);

      if (!node.empty()) {
        if (!isApplicable) {
          node.style('opacity', 0.4);
        } else {
          node.style('opacity', 1);
        }
      }
    });
  }

  /**
   * Check if component is applicable for current config level
   */
  isComponentApplicable(productId) {
    // Define which components are required for each profile
    const profileRequirements = {
      minimal: ['ivig', 'ivd', 'postgresql'], // Minimal has core components
      ha: ['ivig', 'ivd', 'postgresql', 'proxy', 'integrator'], // HA adds more
    };

    return profileRequirements[this.configLevel].includes(productId);
  }

  /**
   * Check if component is in HA configuration
   */
  isComponentInHA(productId) {
    const haRequirements = {
      ivig: ['replicas', 'affinity', 'backup'],
      ivd: ['replication', 'backend'],
      proxy: ['failover', 'consistency'],
      postgresql: ['multiaz', 'backup'],
    };

    if (!this.currentValues || !haRequirements[productId]) {
      return false;
    }

    const values = this.currentValues[productId] || {};
    return haRequirements[productId].some(field => values[field]);
  }

  /**
   * Get required fields for a component at current profile level
   */
  getRequiredFields(productId) {
    const requirements = {
      minimal: {
        ivig: ['replicas', 'resources'],
        ivd: ['server.replicas', 'proxy.replicas'],
        proxy: ['replicas', 'routing'],
        integrator: ['enabled', 'schedule'],
        postgresql: ['external', 'storage'],
        mq: ['enabled'],
        auth: ['policies'],
      },
      ha: {
        ivig: ['replicas', 'resources', 'tls', 'affinity', 'backup'],
        ivd: ['server.replicas', 'server.backend', 'proxy.replicas', 'proxy.ha', 'replication'],
        proxy: ['replicas', 'routing', 'failover', 'consistency', 'monitoring'],
        integrator: ['enabled', 'schedule', 'parallelism', 'retry', 'audit'],
        postgresql: ['external', 'storage', 'backup', 'monitoring', 'multiaz'],
        mq: ['enabled', 'replicas', 'persistence', 'monitoring'],
        auth: ['policies', 'mfa', 'audit', 'backup'],
      },
    };

    return (requirements[this.configLevel] && requirements[this.configLevel][productId]) || [];
  }

  /**
   * Show context menu on node right-click
   * Allows quick toggles without opening full editor
   */
  showContextMenu(nodeId, event) {
    event.preventDefault();

    const menu = document.createElement('div');
    menu.className = 'context-menu';
    menu.style.position = 'fixed';
    menu.style.top = event.clientY + 'px';
    menu.style.left = event.clientX + 'px';
    menu.style.zIndex = '10000';

    menu.innerHTML = `
      <div class="context-menu-item" data-action="edit">
        <span>✎</span> Edit Configuration
      </div>
      <div class="context-menu-item" data-action="toggle-ha">
        <span>⚡</span> Toggle HA Features
      </div>
      <div class="context-menu-item" data-action="view-status">
        <span>ⓘ</span> View Status
      </div>
      <hr style="margin: 4px 0; opacity: 0.3;">
      <div class="context-menu-item" data-action="close">
        <span>✕</span> Close
      </div>
    `;

    document.body.appendChild(menu);

    menu.querySelectorAll('.context-menu-item').forEach(item => {
      item.addEventListener('click', () => {
        const action = item.dataset.action;
        this.handleContextMenuAction(action, nodeId);
        menu.remove();
      });
    });

    document.addEventListener('click', () => {
      menu.remove();
    }, { once: true });
  }

  /**
   * Handle context menu actions
   */
  handleContextMenuAction(action, nodeId) {
    switch (action) {
      case 'edit':
        this.diagram.handleNodeClick(this.diagram.cy.$(`#${nodeId}`));
        break;
      case 'toggle-ha':
        this.showHAToggleDialog(nodeId);
        break;
      case 'view-status':
        this.showComponentStatus(nodeId);
        break;
      case 'close':
        // Just close menu
        break;
    }
  }

  /**
   * Show HA feature toggle dialog
   */
  showHAToggleDialog(nodeId) {
    const haFeatures = {
      ivig: ['affinity', 'backup', 'tls'],
      ivd: ['replication', 'backend', 'monitoring'],
      proxy: ['failover', 'consistency', 'monitoring'],
      postgresql: ['multiaz', 'backup', 'monitoring'],
    };

    const features = haFeatures[nodeId] || [];
    if (features.length === 0) {
      showNotification(`${nodeId} doesn't support HA features`, 'info');
      return;
    }

    // Show feature toggle UI
    showNotification(
      `HA Features for ${nodeId}: ${features.join(', ')}. Open editor to configure.`,
      'info'
    );
  }

  /**
   * Show component status (completeness, applicable config level, etc.)
   */
  showComponentStatus(nodeId) {
    const values = this.currentValues?.[nodeId] || {};
    const completeness = this.getComponentCompleteness(nodeId, values);
    const applicable = this.isComponentApplicable(nodeId);

    const status = `
${nodeId.toUpperCase()} Configuration Status:
- Applicable for "${this.configLevel}" profile: ${applicable ? '✓' : '✗'}
- Configuration completeness: ${completeness.isComplete ? '100% ✓' : completeness.hasSome ? 'Partial' : 'Empty'}
- Missing fields: ${completeness.missingFields.length > 0 ? completeness.missingFields.join(', ') : 'None'}
    `;

    showNotification(status, 'info');
  }
}

// Global bindings instance
let diagramBindings;
