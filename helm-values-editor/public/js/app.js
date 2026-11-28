/**
 * Main Application - Orchestrator
 * Coordinates diagram, editor, environment selection, and UI state
 */

class HelmValuesEditor {
  constructor() {
    this.currentEnvironment = null;
    this.currentValues = null;
    this.products = [];
  }

  async initialize() {
    try {
      // Load environments and products
      await this.loadEnvironments();
      await this.loadProducts();

      // Set up event listeners
      this.setupEventListeners();

      // Load initial values and render diagram
      if (this.currentEnvironment) {
        await this.loadValues(this.currentEnvironment);
      }
    } catch (error) {
      console.error('Failed to initialize app:', error);
      showNotification('Failed to initialize app. Check console for details.', 'error');
    }
  }

  async loadEnvironments() {
    try {
      const { environments } = await api.getEnvironments();
      
      if (environments.length === 0) {
        showNotification('No Helm environments found. Expected: values-dev.yaml, values-test.yaml, values-prod.yaml', 'warning');
        return;
      }

      const select = document.getElementById('env-select');
      select.innerHTML = '';

      environments.forEach(env => {
        const option = document.createElement('option');
        option.value = env;
        option.textContent = env.charAt(0).toUpperCase() + env.slice(1);
        select.appendChild(option);
      });

      // Set first environment as default
      this.currentEnvironment = environments[0];
      select.value = this.currentEnvironment;
    } catch (error) {
      console.error('Failed to load environments:', error);
      showNotification('Failed to load environments', 'error');
    }
  }

  async loadProducts() {
    try {
      const { products } = await api.getProducts();
      this.products = products;

      // Render products list in sidebar
      this.renderProductsList(products);

      // Initialize diagram
      diagram = new ArchitectureDiagram('diagram-container');
      await diagram.initialize(products);

      // Initialize diagram bindings (configuration ↔ diagram reactivity)
      diagramBindings = new DiagramBindings(diagram, editorPanel);
      diagramBindings.initialize();
    } catch (error) {
      console.error('Failed to load products:', error);
      showNotification('Failed to load products', 'error');
    }
  }

  renderProductsList(products) {
    const container = document.getElementById('products-list');
    container.innerHTML = '';

    products.forEach(product => {
      const item = document.createElement('div');
      item.className = 'product-item';
      item.dataset.productId = product.id;
      item.innerHTML = `
        <span class="product-icon">${product.icon}</span>
        <span class="product-name">${product.name}</span>
      `;
      
      item.addEventListener('click', () => {
        this.selectProduct(product.id);
      });

      container.appendChild(item);
    });
  }

  selectProduct(productId) {
    // Update UI
    document.querySelectorAll('.product-item').forEach(item => {
      item.classList.remove('active');
    });
    document.querySelector(`[data-product-id="${productId}"]`).classList.add('active');

    // Highlight in diagram
    if (diagram) {
      diagram.highlightProduct(productId);
    }

    // Open editor
    this.openProductEditor(productId);
  }

  async loadValues(env) {
    try {
      const { values } = await api.getValues(env);
      this.currentValues = values;
      
      // Update diagram bindings with new configuration values
      if (diagramBindings) {
        diagramBindings.currentValues = values;
        diagramBindings.updateAllComponentVisuals();
      }
    } catch (error) {
      console.error(`Failed to load values for ${env}:`, error);
      showNotification(`Failed to load values for ${env}`, 'error');
    }
  }

  async openProductEditor(productId) {
    try {
      await editorPanel.open(productId, this.currentValues, this.currentEnvironment);
    } catch (error) {
      console.error('Failed to open editor:', error);
      showNotification('Failed to open editor', 'error');
    }
  }

  setupEventListeners() {
    // Environment selector
    const envSelect = document.getElementById('env-select');
    envSelect.addEventListener('change', async (e) => {
      this.currentEnvironment = e.target.value;
      await this.loadValues(this.currentEnvironment);
      showNotification(`Switched to ${e.target.value}`, 'info');
    });

    // Panel pin button
    const pinBtn = document.getElementById('panel-pin-btn');
    if (pinBtn) {
      pinBtn.addEventListener('click', () => togglePanelPin());
    }

    // Node selection from diagram
    document.addEventListener('nodeSelected', (e) => {
      const productId = e.detail.id;
      this.openProductEditor(productId);
    });

    // Values updated
    document.addEventListener('valuesUpdated', async () => {
      await this.loadValues(this.currentEnvironment);
      showNotification('Diagram updated', 'success');
    });

    // Window resize - refresh diagram layout
    window.addEventListener('resize', () => {
      if (diagram) {
        diagram.refresh();
      }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // ESC to close panel
      if (e.key === 'Escape' && editorPanel.isOpen) {
        closeEditorPanel();
      }
      // Ctrl+S to save (if panel is open)
      if ((e.ctrlKey || e.metaKey) && e.key === 's' && editorPanel.isOpen) {
        e.preventDefault();
        saveEditorChanges();
      }
      // Ctrl+P to toggle pin
      if ((e.ctrlKey || e.metaKey) && e.key === 'p' && editorPanel.isOpen) {
        e.preventDefault();
        togglePanelPin();
      }
    });
      }
    });
  }
}

// Global app instance
let app;

// Initialize on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    app = new HelmValuesEditor();
    app.initialize();
  });
} else {
  app = new HelmValuesEditor();
  app.initialize();
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Show notification toast
 */
function showNotification(message, type = 'info') {
  const container = document.getElementById('notification');
  container.textContent = message;
  container.className = `notification ${type}`;
  container.style.display = 'block';

  // Auto-hide after 4 seconds
  setTimeout(() => {
    container.style.display = 'none';
  }, 4000);
}

/**
 * Export current diagram as PNG
 */
function exportDiagram() {
  if (diagram) {
    const png = diagram.export();
    const link = document.createElement('a');
    link.href = png;
    link.download = `ivig-architecture-${new Date().toISOString().slice(0, 10)}.png`;
    link.click();
  }
}

/**
 * Export current values as YAML
 */
function exportValues() {
  if (app.currentValues) {
    const yaml = generateYaml(app.currentValues);
    const blob = new Blob([yaml], { type: 'application/x-yaml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `values-${app.currentEnvironment}.yaml`;
    link.click();
    URL.revokeObjectURL(url);
  }
}

/**
 * Generate YAML from object (simple implementation)
 */
function generateYaml(obj, indent = 0) {
  const spaces = ' '.repeat(indent);
  let yaml = '';

  if (typeof obj !== 'object' || obj === null) {
    return String(obj);
  }

  if (Array.isArray(obj)) {
    obj.forEach(item => {
      yaml += `${spaces}- ${generateYaml(item, indent + 2)}\n`;
    });
    return yaml.trim();
  }

  Object.entries(obj).forEach(([key, value]) => {
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      yaml += `${spaces}${key}:\n`;
      yaml += generateYaml(value, indent + 2);
    } else if (Array.isArray(value)) {
      yaml += `${spaces}${key}:\n`;
      yaml += generateYaml(value, indent + 2);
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

// Global error handler
window.addEventListener('error', (e) => {
  console.error('Unhandled error:', e.error);
  showNotification(`Error: ${e.message}`, 'error');
});

window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled promise rejection:', e.reason);
  showNotification(`Error: ${e.reason}`, 'error');
});
