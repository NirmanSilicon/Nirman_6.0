/* Shared by the React app and the standalone presentation screens. */
(function () {
  'use strict';
  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  }
  function type(value) {
    return value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
  }
  function primitive(value) {
    return node('span', JSON.stringify(value) ?? 'null', 'jx-value jx-' + type(value));
  }
  function branch(value, key, depth) {
    const kind = type(value);
    const container = kind === 'object' || kind === 'array';
    const label = node('span', key, 'jx-key');
    if (!container) {
      const row = node('div', undefined, 'jx-leaf');
      if (key !== null) row.append(label, node('span', ': ', 'jx-punctuation'));
      row.append(primitive(value));
      return row;
    }
    const entries = Object.entries(value);
    const details = node('details', undefined, 'jx-branch');
    const summary = node('summary');
    if (key !== null) summary.append(label);
    summary.append(node('span', kind === 'array' ? '[ ]' : '{ }', 'jx-bracket'),
      node('span', entries.length + (kind === 'array' ? ' items' : ' fields'), 'jx-count'));
    details.append(summary);
    let populated = false;
    function populate() {
      if (populated) return;
      populated = true;
      const children = node('div', undefined, 'jx-children');
      for (const [childKey, child] of entries) children.append(branch(child, childKey, depth + 1));
      if (!entries.length) children.append(node('span', kind === 'array' ? 'Empty array' : 'Empty object', 'jx-empty'));
      details.append(children);
    }
    details.addEventListener('toggle', () => { if (details.open) populate(); });
    details.open = depth < 2;
    if (details.open) populate();
    return details;
  }
  function highlighted(text) {
    const pre = node('pre', undefined, 'jx-code');
    pre.tabIndex = 0;
    pre.setAttribute('aria-label', 'Formatted JSON');
    const tokens = /("(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
    for (const line of text.split('\n')) {
      const row = node('span', undefined, 'jx-line');
      let offset = 0;
      for (const match of line.matchAll(tokens)) {
        row.append(document.createTextNode(line.slice(offset, match.index)));
        const token = match[0];
        const kind = token.startsWith('"') ? (token.endsWith(':') ? 'key' : 'string') : /^(true|false)$/.test(token) ? 'boolean' : token === 'null' ? 'null' : 'number';
        row.append(node('span', token, 'jx-' + kind));
        offset = match.index + token.length;
      }
      row.append(document.createTextNode(line.slice(offset)));
      pre.append(row);
    }
    return pre;
  }
  function createJsonViewer(value, options) {
    const title = options?.label || 'Structured data';
    const text = JSON.stringify(value, null, 2) ?? 'null';
    const viewer = node('section', undefined, 'jx-viewer');
    viewer.setAttribute('aria-label', title);
    const toolbar = node('div', undefined, 'jx-toolbar');
    const heading = node('div', undefined, 'jx-heading');
    heading.append(node('span', '{ }', 'jx-mark'), node('strong', title),
      node('span', new Intl.NumberFormat().format(new TextEncoder().encode(text).length) + ' B', 'jx-size'));
    const controls = node('div', undefined, 'jx-controls');
    const treeButton = node('button', 'Tree'), jsonButton = node('button', 'JSON');
    const copyButton = node('button', 'Copy JSON', 'jx-copy');
    for (const button of [treeButton, jsonButton, copyButton]) button.type = 'button';
    treeButton.setAttribute('aria-label', 'Show JSON tree');
    jsonButton.setAttribute('aria-label', 'Show formatted JSON');
    treeButton.setAttribute('aria-pressed', 'true'); jsonButton.setAttribute('aria-pressed', 'false');
    controls.append(treeButton, jsonButton, copyButton); toolbar.append(heading, controls);
    const body = node('div', undefined, 'jx-body');
    body.append(branch(value, null, 0));
    const status = node('span', undefined, 'jx-status'); status.setAttribute('role', 'status');
    function view(raw) {
      treeButton.setAttribute('aria-pressed', String(!raw)); jsonButton.setAttribute('aria-pressed', String(raw));
      body.replaceChildren(raw ? highlighted(text) : branch(value, null, 0));
    }
    treeButton.onclick = () => view(false); jsonButton.onclick = () => view(true);
    copyButton.onclick = async () => {
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = 'JSON copied';
      } catch { status.textContent = 'Copy unavailable. Select text in JSON view.'; view(true); }
    };
    viewer.append(toolbar, body, status);
    return viewer;
  }
  function renderJson(target, value, options) {
    target.replaceChildren(createJsonViewer(value, options));
  }
  const api = { createJsonViewer, renderJson };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.AgentXJson = api;
})();
