"""Provide an isolated chart and browser for editor behavior tests."""

import hashlib
import html
import os
import shutil
import socket
import subprocess
import time
import urllib.request
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
CHART = ROOT.parent / "smarterkit"


def pytest_addoption(parser):
    parser.addoption("--screenshots-dir", help="Save browser evidence and a passing-test gallery")


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    outcome = yield
    report = outcome.get_result()
    directory = item.config.getoption("--screenshots-dir")
    page = getattr(item, "_evidence_page", None)
    if report.when == "call" and directory and page:
        destination = Path(directory)
        destination.mkdir(parents=True, exist_ok=True)
        name = hashlib.sha256(item.nodeid.encode()).hexdigest()[:16] + ".png"
        page.screenshot(path=str(destination / name), full_page=True)
        if report.passed and not hasattr(report, "wasxfail"):
            item._passing_screenshot = (item.nodeid, name)
    if report.when == "teardown" and report.passed:
        screenshot = getattr(item, "_passing_screenshot", None)
        if screenshot:
            item.config._passing_screenshots.append(screenshot)


def pytest_configure(config):
    config._passing_screenshots = []


def pytest_sessionfinish(session, exitstatus):
    directory = session.config.getoption("--screenshots-dir")
    if directory:
        destination = Path(directory)
        destination.mkdir(parents=True, exist_ok=True)
        entries = "\n".join(
            f'<figure><figcaption>{html.escape(nodeid)}</figcaption>'
            f'<a href="{name}"><img src="{name}" alt="{html.escape(nodeid, quote=True)}" '
            'style="max-width:100%"></a></figure>'
            for nodeid, name in session.config._passing_screenshots
        )
        (destination / "index.html").write_text(
            '<!doctype html><html lang="en"><meta charset="utf-8">'
            f"<title>Passing browser screenshots</title><h1>Passing browser screenshots</h1>{entries}</html>",
            encoding="utf-8",
        )


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as playwright:
        instance = playwright.chromium.launch()
        yield instance
        instance.close()


@pytest.fixture
def chart(tmp_path):
    path = tmp_path / "chart"
    (path / "values").mkdir(parents=True)
    (path / "values.yaml").write_text(
        "services:\n  isvgim:\n    config:\n      replicas: 1\n    ports:\n      https: 9443\n"
        "  isvdi:\n    ports:\n      object: 42001\n"
        "  isvd:\n    rootSuffix: dc=ivig\n  isvdproxy:\n    enabled: false\n",
        encoding="utf-8",
    )
    (path / "values-config.yaml").write_text(
        "general:\n  install:\n    deployDb: true\n    deployLdap: true\n    deployIsvdi: false\n"
        "db:\n  name: ivig\n",
        encoding="utf-8",
    )
    return path


@pytest.fixture
def real_chart(tmp_path):
    path = tmp_path / "chart"
    shutil.copytree(CHART, path, ignore=lambda directory, names:
                    {"values"} if Path(directory) == CHART else set())
    (path / "values").mkdir()
    return path


def start_editor(chart, browser, request):
    values = chart / "values" / "values-dev.yaml"
    values.write_text("# Keep this comment\nunrelated:\n  custom: original\n", encoding="utf-8")
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    env = {**os.environ, "HOST": "127.0.0.1", "PORT": str(port), "HELM_CHART_PATH": str(chart)}
    server = subprocess.Popen(
        ["node", str(ROOT / "server.js")], cwd=ROOT, env=env,
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    url = f"http://127.0.0.1:{port}"
    try:
        for _ in range(100):
            try:
                with urllib.request.urlopen(url, timeout=1):
                    break
            except OSError:
                if server.poll() is not None:
                    pytest.fail("Editor server exited before becoming ready")
                time.sleep(0.1)
        else:
            pytest.fail("Editor server did not start")
        context = browser.new_context()
        page = context.new_page()
        request.node._evidence_page = page
        yield page, url, values
        context.close()
    finally:
        server.terminate()
        server.wait(timeout=10)


@pytest.fixture
def editor(chart, browser, request):
    yield from start_editor(chart, browser, request)


@pytest.fixture
def real_editor(real_chart, browser, request):
    yield from start_editor(real_chart, browser, request)
