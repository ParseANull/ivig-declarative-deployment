/**
 * Editor Modal - Product Value Editing Interface
 * Handles form creation, validation, and YAML generation
 */

class EditorModal {
  constructor() {
    this.currentProduct = null;
    this.currentValues = null;
    this.currentEnvironment = null;
    this.originalValues = null;
    this.isOpen = false;
  }

  async open(productId, values, environment) {
    this.currentProduct = productId;
    this.currentValues = JSON.parse(JSON.stringify(values));
    this.currentEnvironment = environment;
    this.originalValues = JSON.parse(JSON.stringify(values));

    // Set title
    const titleEl = document.getElementById('editor-title');
    const product = document.querySelector(`[data-product-id="${productId}"]`);
    const productName = product?.querySelector('.product-name')?.textContent || productId;
    titleEl.textContent = `Edit ${productName} - ${environment}`;

    // Create form
    await this.renderForm(productId, values);

    // Show modal
    const modal = document.getElementById('editor-modal');
    modal.style.display = 'flex';
    this.isOpen = true;

    // Update YAML preview
    this.updateYamlPreview();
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

  formatLabel(key) {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .trim();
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
    const modal = document.getElementById('editor-modal');
    modal.style.display = 'none';
    this.isOpen = false;
    this.currentProduct = null;
    this.currentValues = null;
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

      // Close modal and refresh diagram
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

// Global editor modal instance
const editorModal = new EditorModal();

// Modal control functions
function openEditorModal() {
  // Will be called by app.js when node is selected
}

function closeEditorModal() {
  editorModal.close();
}

function saveEditorChanges() {
  editorModal.save();
}
