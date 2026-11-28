/**
 * API Client - REST API Wrapper
 * Handles all communication with Express backend
 */

class ApiClient {
  constructor(baseUrl = '/api') {
    this.baseUrl = baseUrl;
    this.defaultHeaders = {
      'Content-Type': 'application/json',
    };
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: this.defaultHeaders,
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(error.error || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API Error [${options.method || 'GET'} ${endpoint}]:`, error);
      throw error;
    }
  }

  /**
   * GET /api/environments
   * Returns list of available Helm value environments
   */
  async getEnvironments() {
    return this.request('/environments');
  }

  /**
   * GET /api/values/:env
   * Returns parsed YAML values for specified environment
   */
  async getValues(env) {
    return this.request(`/values/${env}`);
  }

  /**
   * POST /api/values/:env
   * Saves YAML values for specified environment
   */
  async saveValues(env, values) {
    return this.request(`/values/${env}`, {
      method: 'POST',
      body: JSON.stringify({ values }),
    });
  }

  /**
   * POST /api/validate
   * Validates values against schema for specified environment
   */
  async validateValues(values, environment) {
    return this.request('/validate', {
      method: 'POST',
      body: JSON.stringify({ values, environment }),
    });
  }

  /**
   * GET /api/products
   * Returns metadata about products in IVIG ecosystem
   */
  async getProducts() {
    return this.request('/products');
  }

  /**
   * GET /api/products/:id
   * Returns detailed schema for specified product
   */
  async getProductSchema(productId) {
    return this.request(`/products/${productId}`);
  }

  /**
   * GET /api/schemas/product-config
   * Returns full product configuration schema
   */
  async getProductConfigSchema() {
    return this.request('/schemas/product-config');
  }

  /**
   * GET /api/values/:env/diff
   * Returns diff between current and next promotion target
   */
  async getDiff(env) {
    return this.request(`/values/${env}/diff`);
  }
}

// Global API client instance
const api = new ApiClient();
