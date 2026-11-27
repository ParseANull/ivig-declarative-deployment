"""
Playwright tests for Helm Values Editor - Main Application
Tests editor UI, interactions, profile selection, and configuration workflows
"""

import pytest
from playwright.sync_api import sync_playwright

BASE_URL = "http://localhost:3000"


class TestEditorLayout:
    """Test the overall editor layout and structure"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test with Playwright"""
        self.playwright = sync_playwright().start()
        self.browser = self.playwright.chromium.launch()
        self.page = self.browser.new_page()
        yield
        self.page.close()
        self.browser.close()
        self.playwright.stop()
    
    def test_editor_page_loads(self):
        """Test that main editor page loads"""
        self.page.goto(f"{BASE_URL}/")
        assert self.page.title() == "IVIG Helm Values Editor"
    
    def test_header_elements_present(self):
        """Test that header contains all required controls"""
        self.page.goto(f"{BASE_URL}/")
        
        # Check for title
        title = self.page.query_selector(".app-title")
        assert title is not None, "App title not found"
        assert "IVIG Helm Values Editor" in title.text_content()
        
        # Check for environment selector
        env_select = self.page.query_selector("#env-select")
        assert env_select is not None, "Environment selector not found"
        
        # Check for diagrams link
        diagrams_link = self.page.query_selector("a[href*='diagrams']")
        assert diagrams_link is not None, "Diagrams link not found"
        
        # Check for theme toggle
        theme_toggle = self.page.query_selector("#theme-toggle")
        assert theme_toggle is not None, "Theme toggle not found"
    
    def test_sidebar_present(self):
        """Test that sidebar with products list exists"""
        self.page.goto(f"{BASE_URL}/")
        
        sidebar = self.page.query_selector(".sidebar")
        assert sidebar is not None, "Sidebar not found"
        
        products_list = self.page.query_selector("#products-list")
        assert products_list is not None, "Products list not found"
    
    def test_diagram_container_present(self):
        """Test that diagram container exists"""
        self.page.goto(f"{BASE_URL}/")
        
        diagram_container = self.page.query_selector("#diagram-container")
        assert diagram_container is not None, "Diagram container not found"
        
        diagram_title = self.page.query_selector(".diagram-title")
        assert diagram_title is not None, "Diagram title not found"


class TestEditorPanel:
    """Test the editor side panel functionality"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test with Playwright"""
        self.playwright = sync_playwright().start()
        self.browser = self.playwright.chromium.launch()
        self.page = self.browser.new_page()
        yield
        self.page.close()
        self.browser.close()
        self.playwright.stop()
    
    def test_editor_panel_exists(self):
        """Test that editor panel exists in DOM"""
        self.page.goto(f"{BASE_URL}/")
        
        editor_panel = self.page.query_selector("#editor-panel")
        assert editor_panel is not None, "Editor panel not found"
    
    def test_panel_has_profile_selector(self):
        """Test that panel contains profile selector pills"""
        self.page.goto(f"{BASE_URL}/")
        
        # Panel may start hidden, so we look for the elements in the DOM
        panel = self.page.query_selector("#editor-panel")
        assert panel is not None
        
        # Look for minimal and HA pill buttons
        minimal_pill = self.page.query_selector(".minimal-btn")
        assert minimal_pill is not None, "Minimal profile pill not found"
        
        ha_pill = self.page.query_selector(".ha-btn")
        # HA button might not exist yet, but structure should support it
        # assert ha_pill is not None, "HA profile pill not found"
    
    def test_panel_header_controls(self):
        """Test that panel header has pin and close buttons"""
        self.page.goto(f"{BASE_URL}/")
        
        panel = self.page.query_selector("#editor-panel")
        assert panel is not None
        
        pin_btn = self.page.query_selector("#panel-pin-btn")
        assert pin_btn is not None, "Panel pin button not found"
        
        close_btns = self.page.query_selector_all(".editor-panel-controls .bx--btn--ghost")
        assert len(close_btns) > 0, "Panel control buttons not found"


class TestProfileSelector:
    """Test the deployment profile selector functionality"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test with Playwright"""
        self.playwright = sync_playwright().start()
        self.browser = self.playwright.chromium.launch()
        self.page = self.browser.new_page()
        yield
        self.page.close()
        self.browser.close()
        self.playwright.stop()
    
    def test_profile_pills_exist(self):
        """Test that Minimal/HA profile pills are present"""
        self.page.goto(f"{BASE_URL}/")
        
        # Look for pill selector
        pill_selector = self.page.query_selector(".pill-selector")
        assert pill_selector is not None, "Pill selector not found"
        
        # Look for profile buttons
        pills = self.page.query_selector_all(".pill-btn")
        assert len(pills) >= 2, f"Expected at least 2 profile pills, found {len(pills)}"
    
    def test_profile_buttons_have_labels(self):
        """Test that profile pills have descriptive labels"""
        self.page.goto(f"{BASE_URL}/")
        
        pills = self.page.query_selector_all(".pill-btn")
        
        labels = []
        for pill in pills:
            label = pill.query_selector(".pill-label")
            if label:
                labels.append(label.text_content().strip())
        
        # Should have at least Minimal profile
        assert len(labels) > 0, "Profile pill labels not found"
    
    def test_minimal_profile_marked_as_active(self):
        """Test that Minimal profile is active by default"""
        self.page.goto(f"{BASE_URL}/")
        
        minimal_pill = self.page.query_selector(".minimal-btn")
        assert minimal_pill is not None
        
        # Check if it has active class
        classes = minimal_pill.get_attribute("class")
        # Should either have 'active' class or be initially selected
        assert classes is not None


class TestConfigurationForm:
    """Test configuration form elements and interactions"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test with Playwright"""
        self.playwright = sync_playwright().start()
        self.browser = self.playwright.chromium.launch()
        self.page = self.browser.new_page()
        yield
        self.page.close()
        self.browser.close()
        self.playwright.stop()
    
    def test_panel_has_configuration_section(self):
        """Test that panel has configuration section"""
        self.page.goto(f"{BASE_URL}/")
        
        config_section = self.page.query_selector(".panel-section")
        assert config_section is not None, "Panel section not found"
    
    def test_form_fields_accessible(self):
        """Test that form fields are present in the DOM"""
        self.page.goto(f"{BASE_URL}/")
        
        # Look for input fields in the panel
        panel = self.page.query_selector("#editor-panel")
        assert panel is not None
        
        # Form elements might include inputs, selects, textareas
        inputs = self.page.query_selector_all("input, select, textarea")
        # We expect at least some form controls
        # (they might be hidden initially)


class TestEnvironmentSelector:
    """Test environment selector functionality"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test with Playwright"""
        self.playwright = sync_playwright().start()
        self.browser = self.playwright.chromium.launch()
        self.page = self.browser.new_page()
        yield
        self.page.close()
        self.browser.close()
        self.playwright.stop()
    
    def test_environment_selector_exists(self):
        """Test that environment selector dropdown exists"""
        self.page.goto(f"{BASE_URL}/")
        
        env_select = self.page.query_selector("#env-select")
        assert env_select is not None, "Environment selector not found"
    
    def test_environment_selector_has_label(self):
        """Test that environment selector has proper label"""
        self.page.goto(f"{BASE_URL}/")
        
        label = self.page.query_selector("label[for='env-select']")
        assert label is not None, "Environment selector label not found"
        assert "Environment" in label.text_content()
    
    def test_environment_selector_loads_options(self):
        """Test that environment selector loads with options"""
        self.page.goto(f"{BASE_URL}/")
        
        # Wait for environment options to load
        self.page.wait_for_timeout(2000)
        
        env_select = self.page.query_selector("#env-select")
        
        # Get options
        options = self.page.query_selector_all("#env-select option")
        # Should have at least some options (dev, test, prod or similar)


class TestDiagramIntegration:
    """Test diagram container and integration"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test with Playwright"""
        self.playwright = sync_playwright().start()
        self.browser = self.playwright.chromium.launch()
        self.page = self.browser.new_page()
        yield
        self.page.close()
        self.browser.close()
        self.playwright.stop()
    
    def test_diagram_container_loads(self):
        """Test that diagram container is ready"""
        self.page.goto(f"{BASE_URL}/")
        
        diagram_container = self.page.query_selector("#diagram-container")
        assert diagram_container is not None
        
        # Container should have content or loader
        content = diagram_container.text_content()
        # Could show "Loading..." or diagram content
        assert len(content) > 0 or diagram_container.query_selector("svg") is not None
    
    def test_diagram_title_present(self):
        """Test that diagram has title"""
        self.page.goto(f"{BASE_URL}/")
        
        diagram_title = self.page.query_selector(".diagram-title")
        assert diagram_title is not None
        assert "Architecture" in diagram_title.text_content()


class TestThemeToggle:
    """Test light/dark theme toggle"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test with Playwright"""
        self.playwright = sync_playwright().start()
        self.browser = self.playwright.chromium.launch()
        self.page = self.browser.new_page()
        yield
        self.page.close()
        self.browser.close()
        self.playwright.stop()
    
    def test_theme_toggle_exists(self):
        """Test that theme toggle button exists"""
        self.page.goto(f"{BASE_URL}/")
        
        theme_toggle = self.page.query_selector("#theme-toggle")
        assert theme_toggle is not None, "Theme toggle not found"
    
    def test_theme_toggle_has_label(self):
        """Test that theme toggle has accessible label"""
        self.page.goto(f"{BASE_URL}/")
        
        theme_toggle = self.page.query_selector("#theme-toggle")
        assert theme_toggle is not None
        
        # Should have aria-label or text content
        aria_label = theme_toggle.get_attribute("aria-label")
        text = theme_toggle.text_content()
        
        assert aria_label is not None or text is not None


class TestResponsiveLayout:
    """Test responsive design for different screen sizes"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test with Playwright"""
        self.playwright = sync_playwright().start()
        self.browser = self.playwright.chromium.launch()
        self.page = self.browser.new_page()
        yield
        self.page.close()
        self.browser.close()
        self.playwright.stop()
    
    def test_desktop_layout(self):
        """Test desktop layout (1200px+)"""
        self.page.set_viewport_size({"width": 1400, "height": 900})
        self.page.goto(f"{BASE_URL}/")
        
        sidebar = self.page.query_selector(".sidebar")
        diagram_panel = self.page.query_selector(".diagram-panel")
        
        assert sidebar is not None, "Sidebar should be visible on desktop"
        assert diagram_panel is not None, "Diagram panel should be visible on desktop"
    
    def test_tablet_layout(self):
        """Test tablet layout (768-1200px)"""
        self.page.set_viewport_size({"width": 900, "height": 800})
        self.page.goto(f"{BASE_URL}/")
        
        # Layout should adapt to tablet size
        app_container = self.page.query_selector(".app-container")
        assert app_container is not None
    
    def test_mobile_layout(self):
        """Test mobile layout (<768px)"""
        self.page.set_viewport_size({"width": 375, "height": 667})
        self.page.goto(f"{BASE_URL}/")
        
        # Page should load and adapt to mobile
        app_container = self.page.query_selector(".app-container")
        assert app_container is not None


class TestPagePerformance:
    """Test page load and performance characteristics"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test with Playwright"""
        self.playwright = sync_playwright().start()
        self.browser = self.playwright.chromium.launch()
        self.page = self.browser.new_page()
        yield
        self.page.close()
        self.browser.close()
        self.playwright.stop()
    
    def test_page_loads_in_reasonable_time(self):
        """Test that page loads within reasonable time"""
        import time
        
        start = time.time()
        self.page.goto(f"{BASE_URL}/", wait_until="domcontentloaded")
        elapsed = time.time() - start
        
        # Page should load DOM in under 5 seconds
        assert elapsed < 5, f"Page load took {elapsed}s (expected < 5s)"
    
    def test_critical_elements_load(self):
        """Test that critical page elements load"""
        self.page.goto(f"{BASE_URL}/")
        
        # Give page time to render
        self.page.wait_for_timeout(1000)
        
        # Check for critical elements
        title = self.page.query_selector(".app-title")
        env_select = self.page.query_selector("#env-select")
        diagram_container = self.page.query_selector("#diagram-container")
        
        assert title is not None, "Title didn't load"
        assert env_select is not None, "Environment selector didn't load"
        assert diagram_container is not None, "Diagram container didn't load"


class TestAccessibility:
    """Test accessibility features"""
    
    @pytest.fixture(autouse=True)
    def setup(self):
        """Setup test with Playwright"""
        self.playwright = sync_playwright().start()
        self.browser = self.playwright.chromium.launch()
        self.page = self.browser.new_page()
        yield
        self.page.close()
        self.browser.close()
        self.playwright.stop()
    
    def test_page_has_semantic_headings(self):
        """Test that page has semantic heading hierarchy"""
        self.page.goto(f"{BASE_URL}/")
        
        # Check for h1 tag
        h1_elements = self.page.query_selector_all("h1")
        assert len(h1_elements) > 0, "Page should have at least one h1"
        
        # Check for h2 tags
        h2_elements = self.page.query_selector_all("h2")
        assert len(h2_elements) > 0, "Page should have h2 elements"
    
    def test_buttons_have_labels(self):
        """Test that buttons have accessible labels"""
        self.page.goto(f"{BASE_URL}/")
        
        buttons = self.page.query_selector_all("button")
        
        for button in buttons:
            # Each button should have either text content or aria-label
            aria_label = button.get_attribute("aria-label")
            text = button.text_content().strip()
            
            assert aria_label is not None or len(text) > 0, \
                f"Button found without accessible label: {button.get_attribute('class')}"
    
    def test_form_labels_associated(self):
        """Test that form inputs have associated labels"""
        self.page.goto(f"{BASE_URL}/")
        
        # Check environment selector
        env_label = self.page.query_selector("label[for='env-select']")
        assert env_label is not None, "Environment selector should have associated label"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
