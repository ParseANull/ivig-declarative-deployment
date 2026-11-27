/**
 * Editor Panel - Product Value Editing Interface with Swimlane Endpoints
 * Handles form creation, validation, YAML generation, and API endpoint visualization
 */

class EditorPanel {
  constructor() {
    this.currentProduct = null;
    this.currentValues = null;
    this.currentEnvironment = null;
    this.originalValues = null;
    this.isOpen = false;
    this.isPinned = false;
    this.configLevel = 'minimal'; // 'minimal' or 'ha'
    this.productEndpoints = this.initializeEndpoints();
    this.fieldRequirements = this.initializeFieldRequirements();
  }

  initializeFieldRequirements() {
    return {
      ivig: {
        minimal: ['replicas', 'resources'],
        ha: ['replicas', 'resources', 'tls', 'affinity', 'backup'],
      },
      ivd: {
        minimal: ['server.replicas', 'proxy.replicas'],
        ha: ['server.replicas', 'server.backend', 'proxy.replicas', 'proxy.ha', 'replication'],
      },
      proxy: {
        minimal: ['replicas', 'routing'],
        ha: ['replicas', 'routing', 'failover', 'consistency', 'monitoring'],
      },
      integrator: {
        minimal: ['enabled', 'schedule'],
        ha: ['enabled', 'schedule', 'parallelism', 'retry', 'audit'],
      },
      postgresql: {
        minimal: ['external', 'storage'],
        ha: ['external', 'storage', 'backup', 'monitoring', 'multiaz'],
      },
      mq: {
        minimal: ['enabled'],
        ha: ['enabled', 'replicas', 'persistence', 'monitoring'],
      },
      auth: {
        minimal: ['policies'],
        ha: ['policies', 'mfa', 'audit', 'backup'],
      },
    };
  }

  initializeEndpoints() {
    return {
      ivig: {
        label: 'IVIG / WebSphere Liberty',
        endpoints: ['GET /api/ivig/config', 'POST /api/ivig/deploy', 'PUT /api/ivig/update'],
      },
      ivd: {
        label: 'IBM Verify Directory Server',
        endpoints: ['GET /api/ivd/topology', 'POST /api/ivd/replicate', 'PUT /api/ivd/sync'],
      },
      proxy: {
        label: 'IBM Verify Directory Proxy',
        endpoints: ['GET /api/proxy/status', 'POST /api/proxy/failover', 'PUT /api/proxy/config'],
      },
      integrator: {
        label: 'IBM Directory Integrator',
        endpoints: ['GET /api/integrator/jobs', 'POST /api/integrator/sync', 'DELETE /api/integrator/jobs/:id'],
      },
      postgresql: {
        label: 'Amazon Aurora PostgreSQL',
        endpoints: ['GET /api/db/status', 'POST /api/db/backup', 'PUT /api/db/config'],
      },
      mq: {
        label: 'IBM MQ / Message Broker',
        endpoints: ['GET /api/mq/status', 'POST /api/mq/queue', 'PUT /api/mq/config'],
      },
      auth: {
        label: 'IBM Security Access & Auth Toolkit',
        endpoints: ['GET /api/auth/policies', 'POST /api/auth/policy', 'PUT /api/auth/update'],
      },
    };
  }

  async open(productId, values, environment) {
    this.currentProduct = productId;
    this.currentValues = JSON.parse(JSON.stringify(values));
    this.currentEnvironment = environment;
    this.originalValues = JSON.parse(JSON.stringify(values));
    this.configLevel = 'minimal'; // Reset to minimal on open

    // Set title
    const titleEl = document.getElementById('editor-title');
    const product = document.querySelector(`[data-product-id="${productId}"]`);
    const productName = product?.querySelector('.product-name')?.textContent || productId;
    titleEl.textContent = `${productName}`;

    // Create form
    await this.renderForm(productId, values);

    // Set config level pills
    document.querySelectorAll('.pill-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector('[data-level="minimal"]').classList.add('active');

    // Render swimlanes
    this.renderSwimlanes(productId);

    // Show panel
    const panel = document.getElementById('editor-panel');
    panel.classList.remove('closed');
    panel.style.display = 'flex';
    this.isOpen = true;

    // Update YAML preview and completeness
    this.updateYamlPreview();
    this.updateFormFieldsForLevel('minimal');
  }

  async renderForm(productId, values) {
    const container = document.getElementById('editor-form-container');
    container.innerHTML = '';

    // Create a simple form for the selected product
    const productValues = values[productId] || {};
    const formHtml = this.generateFormHtml(productId, productValues);
    container.innerHTML = formHtml;

    // Add event listeners for real-time preview update
    const inputs = container.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
      input.addEventListener('change', () => this.updateYamlPreview());
      input.addEventListener('input', () => this.updateYamlPreview());
    });
  }

  generateFormHtml(productId, values) {
    // Simple form generation - can be extended with product-specific schemas
    let html = `<div class="form-group">`;

    // Add common fields
    if (typeof values === 'object' && values !== null) {
      Object.entries(values).forEach(([key, value]) => {
        const inputId = `${productId}-${key}`;
        const inputType = typeof value === 'number' ? 'number' : 'text';
        const inputValue = value;

        html += `
          <div class="form-group">
            <label for="${inputId}" class="form-label">${this.formatLabel(key)}:</label>
            <input 
              type="${inputType}" 
              id="${inputId}" 
              name="${key}" 
              value="${inputValue}"
              class="form-input"
              data-field="${key}"
              data-product="${productId}"
            />
          </div>
        `;
      });
    }

    html += `</div>`;
    return html;
  }

  renderSwimlanes(productId) {
    const container = document.getElementById('endpoints-swimlanes');
    container.innerHTML = '';

    Object.entries(this.productEndpoints).forEach(([endpointKey, { label, endpoints }]) => {
      const isApplicable = endpointKey === productId;
      const swimlaneHtml = `
        <div class="swimlane ${isApplicable ? 'applicable' : 'not-applicable'}">
          <div class="swimlane-label">${label}</div>
          <div class="swimlane-endpoints">
            ${endpoints.map(ep => {
              const method = ep.split(' ')[0];
              return `<span class="endpoint-badge ${method.toLowerCase()}">${ep}</span>`;
            }).join('')}
          </div>
        </div>
      `;
      container.innerHTML += swimlaneHtml;
    });
  }

  formatLabel(key) {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
  }

  setConfigLevel(level) {
    this.configLevel = level;
    
    // Update pill button styles
    document.querySelectorAll('.pill-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector(`[data-level="${level}"]`).classList.add('active');
    
    // Update form visibility and requirements
    this.updateFormFieldsForLevel(level);
    
    // Update completeness
    this.updateCompletenessIndicator();

    // Emit profile change event for diagram bindings
    document.dispatchEvent(new CustomEvent('profileChanged', {
      detail: {
        level: level,
        productId: this.currentProduct,
      }
    }));
  }

  updateFormFieldsForLevel(level) {
    const requirements = this.fieldRequirements[this.currentProduct];
    if (!requirements) return;
    
    const requiredFields = requirements[level] || [];
    const inputs = document.querySelectorAll('input[data-field]');
    
    inputs.forEach(input => {
      const field = input.dataset.field;
      const isRequired = requiredFields.includes(field);
      
      input.required = isRequired;
      const formGroup = input.closest('.form-group');
      if (formGroup) {
        if (isRequired) {
          formGroup.classList.add('required-field');
        } else {
          formGroup.classList.remove('required-field');
        }
      }
    });
  }

  calculateCompleteness() {
    const requirements = this.fieldRequirements[this.currentProduct];
    if (!requirements) return 0;
    
    const requiredFields = requirements[this.configLevel] || [];
    if (requiredFields.length === 0) return 100;
    
    const inputs = document.querySelectorAll('input[data-field]');
    let completedCount = 0;
    
    inputs.forEach(input => {
      const field = input.dataset.field;
      if (requiredFields.includes(field) && input.value) {
        completedCount++;
      }
    });
    
    return Math.round((completedCount / requiredFields.length) * 100);
  }

  updateCompletenessIndicator() {
    const completeness = this.calculateCompleteness();
    const fill = document.getElementById('completeness-fill');
    const text = document.getElementById('completeness-text');
    
    fill.style.width = completeness + '%';
    text.textContent = `${completeness}% Complete`;
    
    // Update status colors
    fill.classList.remove('warning', 'error');
    text.classList.remove('warning', 'error', 'complete');
    
    if (completeness === 100) {
      text.classList.add('complete');
      text.textContent = `✓ ${completeness}% Complete`;
    } else if (completeness >= 70) {
      text.classList.add('warning');
    } else {
      text.classList.add('error');
    }
  }

  updateYamlPreview() {
    const container = document.getElementById('editor-form-container');
    const inputs = container.querySelectorAll('input[data-field]');
    
    // Build updated values object
    const updatedValues = {};
    inputs.forEach(input => {
      const field = input.dataset.field;
      const product = input.dataset.product;
      
      if (!updatedValues[product]) {
        updatedValues[product] = {};
      }
      
      // Type conversion
      let value = input.value;
      if (input.type === 'number') {
        value = parseFloat(value) || 0;
      } else if (input.type === 'checkbox') {
        value = input.checked;
      }
      
      updatedValues[product][field] = value;
    });

    // Merge with original values
    const mergedValues = {
      ...this.currentValues,
      ...updatedValues,
    };

    // Generate YAML
    const yamlString = this.generateYaml(mergedValues);
    const preview = document.getElementById('yaml-preview');
    preview.textContent = yamlString;

    // Store updated values
    this.currentValues = mergedValues;

    // Update completeness indicator
    this.updateCompletenessIndicator();

    // Emit configuration change event for diagram bindings
    document.dispatchEvent(new CustomEvent('configChanged', {
      detail: {
        productId: this.currentProduct,
        values: mergedValues,
        level: this.configLevel,
      }
    }));

    // Emit form updated event
    document.dispatchEvent(new CustomEvent('formUpdated', {
      detail: {
        productId: this.currentProduct,
        values: mergedValues[this.currentProduct] || {},
      }
    }));
  }

  generateYaml(obj, indent = 0) {
    const spaces = ' '.repeat(indent);
    let yaml = '';

    if (typeof obj !== 'object' || obj === null) {
      return String(obj);
    }

    if (Array.isArray(obj)) {
      obj.forEach(item => {
        yaml += `${spaces}- ${this.generateYaml(item, indent + 2)}\n`;
      });
      return yaml.trim();
    }

    Object.entries(obj).forEach(([key, value]) => {
      if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        yaml += `${spaces}${key}:\n`;
        yaml += this.generateYaml(value, indent + 2);
      } else if (Array.isArray(value)) {
        yaml += `${spaces}${key}:\n`;
        yaml += this.generateYaml(value, indent + 2);
      } else {
        const stringValue = String(value);
        if (stringValue.includes('\n') || stringValue.includes(':')) {
          yaml += `${spaces}${key}: "${stringValue}"\n`;
        } else {
          yaml += `${spaces}${key}: ${stringValue}\n`;
        }
      }
    });

    return yaml;
  }

  close() {
    const panel = document.getElementById('editor-panel');
    panel.classList.add('closed');
    this.isOpen = false;
    this.currentProduct = null;
    this.currentValues = null;
  }

  togglePin() {
    const panel = document.getElementById('editor-panel');
    this.isPinned = !this.isPinned;
    const pinBtn = document.getElementById('panel-pin-btn');
    
    if (this.isPinned) {
      panel.classList.add('pinned');
      pinBtn.textContent = '📍';
      pinBtn.title = 'Unpin panel';
    } else {
      panel.classList.remove('pinned');
      pinBtn.textContent = '📌';
      pinBtn.title = 'Pin panel';
    }
  }

  async save() {
    // Show save button loading state
    const saveBtn = document.getElementById('save-btn');
    const originalText = saveBtn.textContent;
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

    try {
      // Validate values
      const validation = await api.validateValues(this.currentValues, this.currentEnvironment);
      if (!validation.valid) {
        showNotification(
          `Validation errors: ${validation.errors.join(', ')}`,
          'error'
        );
        saveBtn.disabled = false;
        saveBtn.textContent = originalText;
        return;
      }

      // Save to server
      await api.saveValues(this.currentEnvironment, this.currentValues);
      
      showNotification(
        `✓ Values saved for ${this.currentEnvironment}`,
        'success'
      );

      // Close panel and refresh diagram
      this.close();
      document.dispatchEvent(new Event('valuesUpdated'));
    } catch (error) {
      showNotification(
        `Error saving values: ${error.message}`,
        'error'
      );
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = originalText;
    }
  }
}

// Global editor panel instance
const editorPanel = new EditorPanel();

// Panel control functions
function openEditorPanel() {
  // Will be called by app.js when node is selected
}

function closeEditorPanel() {
  editorPanel.close();
}

function togglePanelPin() {
  editorPanel.togglePin();
}

function saveEditorChanges() {
  editorPanel.save();
}

function setConfigLevel(level) {
  editorPanel.setConfigLevel(level);
}

// Backward compatibility
const editorModal = editorPanel;
