/**
 * Diagram Rendering - Cytoscape.js Architecture Diagram
 * Visualizes IVIG product relationships and dependencies
 */

class ArchitectureDiagram {
  constructor(containerId = 'diagram-container') {
    this.containerId = containerId;
    this.cy = null;
    this.selectedNodeId = null;
    this.products = [];
  }

  async initialize(products) {
    this.products = products;

    const nodes = this.createNodes(products);
    const edges = this.createEdges(products);

    this.cy = cytoscape({
      container: document.getElementById(this.containerId),
      elements: [...nodes, ...edges],
      style: this.getStyles(),
      layout: this.getLayout(),
      wheelSensitivity: 0.1,
      autounselectify: false,
      boxSelectionEnabled: true,
    });

    // Add event listeners
    this.cy.on('tap', 'node', (evt) => this.handleNodeClick(evt.target));
    this.cy.on('tap', (evt) => {
      if (evt.target === this.cy) {
        this.deselectNode();
      }
    });

    // Fit to view on load
    this.cy.fit(null, 50);
  }

  createNodes(products) {
    return products.map(product => ({
      data: {
        id: product.id,
        label: product.name,
        category: product.category,
        icon: product.icon,
      },
      style: {
        'background-color': product.color,
        'label': product.name,
        'width': '150px',
        'height': '100px',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-size': '13px',
        'font-weight': 'bold',
        'color': '#fff',
        'border-width': '2px',
        'border-color': product.color,
        'text-wrap': 'wrap',
        'text-background-color': product.color,
        'text-background-opacity': 1,
        'text-background-padding': '4px',
      },
    }));
  }

  createEdges(products) {
    const edges = [];

    products.forEach(product => {
      product.dependencies.forEach(depId => {
        edges.push({
          data: {
            id: `${product.id}-${depId}`,
            source: product.id,
            target: depId,
            label: 'depends on',
          },
          style: {
            'line-color': '#8F8F8F',
            'source-arrow-color': '#8F8F8F',
            'target-arrow-color': '#8F8F8F',
            'source-arrow-shape': 'none',
            'target-arrow-shape': 'triangle',
            'width': '2px',
            'line-style': 'solid',
            'arrow-scale': '1.5',
            'curve-style': 'bezier',
          },
        });
      });
    });

    return edges;
  }

  getStyles() {
    return [
      {
        selector: 'node',
        style: {
          'background-fit': 'cover',
          'text-valign': 'center',
          'text-halign': 'center',
        },
      },
      {
        selector: 'node:selected',
        style: {
          'border-width': '4px',
          'border-color': '#FFD700',
          'box-shadow': '0 0 0 3px rgba(255, 215, 0, 0.3)',
        },
      },
      {
        selector: 'node:hover',
        style: {
          'border-width': '3px',
          'cursor': 'pointer',
        },
      },
      {
        selector: 'edge',
        style: {
          'target-arrow-shape': 'triangle',
          'curve-style': 'bezier',
          'line-color': '#999',
          'target-arrow-color': '#999',
          'width': '2px',
        },
      },
      {
        selector: 'edge:hover',
        style: {
          'line-color': '#0043CE',
          'target-arrow-color': '#0043CE',
          'width': '3px',
        },
      },
    ];
  }

  getLayout() {
    return {
      name: 'cose',
      directed: true,
      animate: true,
      animationDuration: 500,
      avoidOverlap: true,
      avoidOverlapPadding: 20,
      nodeSpacing: 10,
      nodeRepulsion: 500000,
      edgeElasticity: 0.1,
      nestingFactor: 0.1,
      gravity: 250,
      numIter: 250,
      initialTemp: 200,
      coolingFactor: 0.995,
      minTemp: 1.75,
      randomize: false,
      componentSpacing: 100,
      edgeElasticity: 0.45,
      nestingFactor: 0.1,
      gravity: 80,
      numIter: 1000,
      tile: false,
    };
  }

  handleNodeClick(node) {
    this.selectNode(node.id());
    // Trigger editor modal (handled in app.js)
    document.dispatchEvent(new CustomEvent('nodeSelected', { detail: node.data() }));
  }

  selectNode(nodeId) {
    if (this.cy) {
      this.cy.$('node').unselect();
      this.cy.$(`#${nodeId}`).select();
      this.selectedNodeId = nodeId;
    }
  }

  deselectNode() {
    if (this.cy) {
      this.cy.$('node').unselect();
      this.selectedNodeId = null;
    }
  }

  highlightProduct(productId) {
    if (this.cy) {
      this.cy.$('node').removeClass('highlighted');
      this.cy.$(`#${productId}`).addClass('highlighted');
    }
  }

  refresh() {
    if (this.cy) {
      this.cy.layout(this.getLayout()).run();
    }
  }

  export() {
    if (this.cy) {
      const png = this.cy.png({ full: true, scale: 2 });
      return png;
    }
  }

  destroy() {
    if (this.cy) {
      this.cy.destroy();
      this.cy = null;
    }
  }
}

// Global diagram instance
let diagram;
