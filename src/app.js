const fileInput = document.getElementById('fileInput');
const output = document.getElementById('output');
const outputContainer = document.getElementById('output-container');
const lineNumbersDiv = document.getElementById('line-numbers');
const help = document.getElementById('help');
const dropzone = document.getElementById('dropzone');
const clipboardDisplayDiv = document.getElementById('clipboard-display');
const clipboardValueSpan = document.getElementById('clipboard-value');
const regexManager = document.getElementById('regex-manager');
const regexList = document.getElementById('regex-list');
const addRegexBtn = document.getElementById('add-regex-btn');
const themeSelect = document.getElementById('theme-select');
const themeSelectorStandalone = document.getElementById('theme-selector-standalone');
const themeSelectorClipboard = document.getElementById('theme-selector-clipboard');
const filterControls = document.getElementById('filter-controls');
const applyFilterBtn = document.getElementById('apply-filter-btn');
const resetFilterBtn = document.getElementById('reset-filter-btn');
const tokenSplitterManager = document.getElementById('token-splitter-manager');
const tokenSplitterInput = document.getElementById('token-splitter');
const applySplitterBtn = document.getElementById('apply-splitter-btn');
const exampleBtns = document.querySelectorAll('.example-btn');

// Theme management
function getStoredTheme() {
  return localStorage.getItem('theme') || 'system';
}

function setStoredTheme(theme) {
  localStorage.setItem('theme', theme);
}

function getSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getEffectiveTheme() {
  const stored = getStoredTheme();
  return stored === 'system' ? getSystemTheme() : stored;
}

function applyTheme(theme) {
  const effectiveTheme = theme === 'system' ? getSystemTheme() : theme;
  document.documentElement.setAttribute('data-theme', effectiveTheme);
}

function initTheme() {
  const storedTheme = getStoredTheme();
  if (themeSelect) {
    themeSelect.value = storedTheme;
  }
  applyTheme(storedTheme);
  
  // Listen for system theme changes when theme is set to "system"
  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  mediaQuery.addEventListener('change', (e) => {
    if (getStoredTheme() === 'system') {
      applyTheme('system');
    }
  });
}

// Initialize theme on page load
initTheme();

// Listen for theme selector changes
if (themeSelect) {
  themeSelect.addEventListener('change', (e) => {
    const selectedTheme = e.target.value;
    setStoredTheme(selectedTheme);
    applyTheme(selectedTheme);
  });
}

// Copiable token filters: array of {pattern, mode: "include"|"exclude"}
let regexRules = [];

// Keep track of only the most recently copied token
let lastCopiedToken = "";
let fileLoaded = false;

// Index of the currently selected/copied token, null if none
let currentTokenIndex = null;
// Cache the tokens and their DOM elements for tabbing/copying
let tokenElements = [];
// Auxiliary array mapping true/false for copiable status per tokenElements[i]
let tokenCopiableStates = [];

// For detecting if the user is entering a number to advance
let pendingTabAdvance = ""; // e.g. stores "3" if user types 3 before tab

// Ensure clipboard is hidden on page load
if (clipboardDisplayDiv) {
  clipboardDisplayDiv.classList.add('hidden');
}

// Regex manager UI functions
function renderRegexRules() {
  regexList.innerHTML = "";
  regexRules.forEach((rule, idx) => {
    const row = document.createElement("div");
    row.className = "regex-row";

    // Regex input
    const regexInput = document.createElement("input");
    regexInput.type = "text";
    regexInput.value = rule.pattern;
    regexInput.placeholder = "Enter regex (e.g., ^\\w+$)";
    regexInput.title = "Regex pattern";
    regexInput.spellcheck = false;
    regexInput.autocomplete = "off";

    // Type selector
    const select = document.createElement("select");
    const optInclude = document.createElement("option");
    optInclude.value = "include";
    optInclude.textContent = "Include";
    select.appendChild(optInclude);
    const optExclude = document.createElement("option");
    optExclude.value = "exclude";
    optExclude.textContent = "Exclude";
    select.appendChild(optExclude);
    select.value = rule.mode;

    // Remove button
    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.textContent = "Remove";
    removeBtn.style.marginLeft = "0.5em";
    removeBtn.onclick = () => {
      regexRules.splice(idx, 1);
      renderRegexRules();
      if(fileLoaded) renderTokens(lastInputFileText);
    };

    // Error message span
    const errorSpan = document.createElement("span");
    errorSpan.className = "error-msg";

    // Listener for regex or type change
    function updateRule() {
      const pattern = regexInput.value;
      const mode = select.value;
      // Validate regex
      let valid = true;
      try {
        new RegExp(pattern);
        errorSpan.textContent = "";
      } catch (e) {
        errorSpan.textContent = "Invalid regex";
        valid = false;
      }
      regexRules[idx] = {pattern, mode};
      if(valid && fileLoaded) renderTokens(lastInputFileText);
    }
    regexInput.addEventListener("input", updateRule);
    select.addEventListener("change", updateRule);

    row.appendChild(regexInput);
    row.appendChild(select);
    row.appendChild(removeBtn);
    row.appendChild(errorSpan);
    regexList.appendChild(row);
  });
  
  // Show/hide filter controls based on whether there are any regex rules
  // Show as soon as any rule is added (even if pattern is empty)
  if (filterControls) {
    if (regexRules.length > 0) {
      filterControls.classList.remove('hidden');
    } else {
      filterControls.classList.add('hidden');
    }
  }
}

addRegexBtn.onclick = () => {
  regexRules.push({pattern: "", mode: "include"});
  renderRegexRules();
};

// Store input text for rerender when file loaded and rules change
let lastInputFileText = "";
// Store original file text for reset functionality
let originalFileText = "";
// Track if filter is currently applied
let filterApplied = false;
// Token splitter pattern (default: whitespace)
let tokenSplitterPattern = "\\s+";

function removeDropzone() {
  if (dropzone && dropzone.parentNode) {
    dropzone.parentNode.removeChild(dropzone);
  }
}

// Move theme selector from standalone position to clipboard box
function moveThemeSelectorToClipboard() {
  if (themeSelect && themeSelectorStandalone && themeSelectorClipboard) {
    // Move the actual select element and label to clipboard box
    const label = themeSelectorStandalone.querySelector('label');
    const select = themeSelectorStandalone.querySelector('select');
    
    if (label && select) {
      // Move elements to clipboard box
      themeSelectorClipboard.appendChild(label);
      themeSelectorClipboard.appendChild(select);
      
      // Hide standalone container
      themeSelectorStandalone.style.display = 'none';
    }
  }
}

function handleFile(file) {
  if (!file) {
    output.textContent = "Please select a file.";
    outputContainer.classList.remove('hidden');
    help.classList.add('hidden');
    fileLoaded = false;
    lastCopiedToken = "";
    currentTokenIndex = null;
    updateClipboardDisplay();
    // Hide token splitter manager and regex manager when no file is loaded
    if (tokenSplitterManager) {
      tokenSplitterManager.classList.add('hidden');
    }
    if (regexManager) {
      regexManager.classList.add('hidden');
    }
    tokenElements = [];
    tokenCopiableStates = [];
    lineNumbersDiv.textContent = "";
    return;
  }
  const reader = new FileReader();
  reader.onload = function(event) {
    const text = event.target.result || "";
    lastInputFileText = text;
    originalFileText = text; // Store original for reset
    filterApplied = false; // Reset filter state
    if (resetFilterBtn) {
      resetFilterBtn.classList.add('hidden');
    }
    renderTokens(text);
    outputContainer.classList.remove('hidden');
    help.classList.remove('hidden');
    fileLoaded = true;
    lastCopiedToken = "";
    currentTokenIndex = null;
    updateClipboardDisplay();
    // Show token splitter manager and regex manager when file is loaded
    if (tokenSplitterManager) {
      tokenSplitterManager.classList.remove('hidden');
    }
    if (regexManager) {
      regexManager.classList.remove('hidden');
    }
    // Move theme selector into clipboard box when file is loaded
    moveThemeSelectorToClipboard();
    // Remove the dropzone once file is loaded
    removeDropzone();
  };
  reader.readAsText(file);
}

// Drag & Drop logic
if (dropzone) {
  dropzone.addEventListener('dragover', function(e) {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });

  dropzone.addEventListener('dragleave', function(e) {
    e.preventDefault();
    dropzone.classList.remove('dragover');
  });

  dropzone.addEventListener('drop', function(e) {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      fileInput.value = ""; // clear previous selection
      handleFile(files[0]);
    }
  });

  // Click dropzone to open file selector
  dropzone.addEventListener('click', function() {
    fileInput.value = ""; // clear previous selection
    fileInput.click();
  });
}

// Input file selection
fileInput.addEventListener('change', function() {
  const file = fileInput.files[0];
  handleFile(file);
});

function escapeHtml(text) {
  var map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, function(m) { return map[m]; });
}

function tokenize(text) {
  // Split into tokens using the configured splitter pattern, but preserve lines.
  const tokens = [];
  // Split on newline, then tokenize each line
  const lines = text.split('\n');
  
  // Create regex from splitter pattern
  // Default to whitespace if pattern is empty or invalid
  let splitterRegex;
  try {
    if (!tokenSplitterPattern || tokenSplitterPattern.trim() === '') {
      splitterRegex = /\s+/;
    } else {
      // Unescape common escape sequences
      let pattern = tokenSplitterPattern
        .replace(/\\n/g, '\n')
        .replace(/\\t/g, '\t')
        .replace(/\\r/g, '\r');
      splitterRegex = new RegExp(pattern);
    }
  } catch (e) {
    // Invalid regex, fall back to whitespace
    console.warn('Invalid splitter pattern, using default whitespace:', e);
    splitterRegex = /\s+/;
  }
  
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    
    if (line.length === 0 && li < lines.length - 1) {
      // blank line, preserve as newline
      tokens.push({text: "", isNewline: true, lineNumber: li + 1});
    } else if (line.length > 0) {
      // Split line into tokens and separators
      // Use a pattern that matches either separators or tokens
      const parts = [];
      let lastIndex = 0;
      let match;
      
      // Reset regex for this line
      const globalRegex = new RegExp(splitterRegex.source, 'g');
      globalRegex.lastIndex = 0;
      
      while ((match = globalRegex.exec(line)) !== null) {
        // Add text before the separator as a token
        if (match.index > lastIndex) {
          const tokenText = line.substring(lastIndex, match.index);
          if (tokenText.length > 0) {
            parts.push({type: 'token', text: tokenText});
          }
        }
        
        // Add the separator
        if (match[0].length > 0) {
          parts.push({type: 'separator', text: match[0]});
        }
        
        lastIndex = globalRegex.lastIndex;
      }
      
      // Add remaining text after last separator
      if (lastIndex < line.length) {
        const tokenText = line.substring(lastIndex);
        if (tokenText.length > 0) {
          parts.push({type: 'token', text: tokenText});
        }
      }
      
      // If no separators found, treat entire line as one token (or use default whitespace splitting)
      if (parts.length === 0) {
        parts.push({type: 'token', text: line});
      }
      
      // Convert parts to tokens
      for (const part of parts) {
        if (part.type === 'token') {
          tokens.push({text: part.text, lineNumber: li + 1});
        } else if (part.type === 'separator') {
          // Check if separator is whitespace
          if (/^\s+$/.test(part.text)) {
            tokens.push({text: part.text, isSpace: true, lineNumber: li + 1});
          } else {
            // Non-whitespace separator - treat as space for display
            tokens.push({text: part.text, isSpace: true, lineNumber: li + 1});
          }
        }
      }
    }
    
    if (li < lines.length - 1) tokens.push({text: "\n", isNewline: true, lineNumber: li + 1});
  }
  return tokens;
}

// Rule application function: returns true if this token is copiable
function isTokenCopiable(tokenText) {
  // Ignore spaces/newlines (copiability is defined only for tokens rendered as .token)
  if (!tokenText) return false;
  // Pre-parse regex rules to [{reObj, mode}] filtering invalid regex
  let parsedRules = [];
  for(let i=0;i<regexRules.length;i++){
    const {pattern, mode} = regexRules[i];
    if (pattern.trim() === "") continue;
    try {
      let re = new RegExp(pattern);
      parsedRules.push({re, mode});
    } catch (e) {
      continue;
    }
  }
  // Split into inclusives and exclusives
  const includes = parsedRules.filter(r => r.mode === "include");
  const excludes = parsedRules.filter(r => r.mode === "exclude");

  if (includes.length > 0) {
    for (let r of includes) {
      if (r.re.test(tokenText)) return true;
    }
    // Only copiable if included by at least one; else not copiable
    return false;
  }
  // Otherwise, check all exclude rules:
  for (let r of excludes) {
    if (r.re.test(tokenText)) return false;
  }
  // Default copiable
  return true;
}

// Rule application function for display filtering: returns true if token should be displayed
function shouldDisplayToken(tokenText) {
  if (!tokenText) return true; // Always show spaces/newlines
  // Pre-parse regex rules to [{reObj, mode}] filtering invalid regex
  let parsedRules = [];
  for(let i=0;i<regexRules.length;i++){
    const {pattern, mode} = regexRules[i];
    if (pattern.trim() === "") continue;
    try {
      let re = new RegExp(pattern);
      parsedRules.push({re, mode});
    } catch (e) {
      continue;
    }
  }
  // Split into inclusives and exclusives
  const includes = parsedRules.filter(r => r.mode === "include");
  const excludes = parsedRules.filter(r => r.mode === "exclude");

  if (includes.length > 0) {
    // If there are include rules, only show tokens that match at least one
    for (let r of includes) {
      if (r.re.test(tokenText)) return true;
    }
    return false; // Don't display if no include rule matches
  }
  // Otherwise, check all exclude rules - hide tokens that match
  for (let r of excludes) {
    if (r.re.test(tokenText)) return false;
  }
  // Default: display the token
  return true;
}

// Apply filter to displayed content
function applyFilter() {
  if (!fileLoaded || !originalFileText) return;
  
  const tokens = tokenize(originalFileText);
  const filteredTokens = [];
  let lastKeptWasToken = false; // Track if last kept item was a token
  let lastKeptIndex = -1; // Track index of last kept token
  
  // Filter tokens based on regex rules
  // Ensure proper spacing to prevent token merging
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    
    if (token.isNewline) {
      // Always keep newlines
      filteredTokens.push(token);
      lastKeptWasToken = false;
      lastKeptIndex = -1;
    } else if (token.isSpace) {
      // Always keep spaces
      filteredTokens.push(token);
      lastKeptWasToken = false;
    } else if (shouldDisplayToken(token.text)) {
      // Keep tokens that should be displayed
      // Check if we need to add a space to prevent merging with previous kept token
      if (lastKeptWasToken && lastKeptIndex >= 0) {
        // Check if there was any space or filtered token between last kept token and this one
        let needsSpace = true;
        for (let j = lastKeptIndex + 1; j < i; j++) {
          if (tokens[j].isSpace) {
            needsSpace = false; // Space already exists
            break;
          }
          if (tokens[j].isNewline) {
            needsSpace = false; // Newline separates them
            break;
          }
        }
        // If no space found between this and previous kept token, add one
        if (needsSpace) {
          filteredTokens.push({text: " ", isSpace: true, lineNumber: token.lineNumber});
        }
      }
      filteredTokens.push(token);
      lastKeptWasToken = true;
      lastKeptIndex = i;
    }
    // Filtered-out tokens are simply not added - spacing is handled above
  }
  
  // Reconstruct text from filtered tokens
  // This preserves the original spacing structure and prevents token merging
  let filteredText = "";
  for (const token of filteredTokens) {
    if (token.isNewline) {
      filteredText += "\n";
    } else if (token.isSpace) {
      filteredText += token.text;
    } else {
      filteredText += token.text;
    }
  }
  
  // Update lastInputFileText and render
  lastInputFileText = filteredText;
  filterApplied = true;
  if (resetFilterBtn) {
    resetFilterBtn.classList.remove('hidden');
  }
  renderTokens(filteredText);
}

// Reset filter to show original content
function resetFilter() {
  if (!fileLoaded || !originalFileText) return;
  
  lastInputFileText = originalFileText;
  filterApplied = false;
  if (resetFilterBtn) {
    resetFilterBtn.classList.add('hidden');
  }
  renderTokens(originalFileText);
}

function renderTokens(text) {
  const tokens = tokenize(text);
  // Group tokens by lines and generate HTML for lines
  let htmlLines = [];
  let linesArr = text.split('\n');
  const numLines = linesArr.length;

  // Precompute copiable array
  let copiableArr = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.isNewline || t.isSpace) {
      copiableArr.push(false);
      continue;
    }
    copiableArr.push(isTokenCopiable(t.text));
  }

  // Prepare token HTML grouped by line number
  let currentLineNum = 1;
  for (let i = 0; i < tokens.length; i++) {
    let t = tokens[i];
    if (t.lineNumber !== undefined) currentLineNum = t.lineNumber;
    if (!htmlLines[currentLineNum - 1]) htmlLines[currentLineNum - 1] = [];

    if (t.isNewline) {
      // do nothing, line will advance on next run
    } else if (t.isSpace) {
      htmlLines[currentLineNum - 1].push(t.text.replace(/ /g, '&nbsp;'));
    } else {
      // Use copiable precomputation for efficiency
      const copiable = copiableArr[i];
      let classList = "token";
      if (!copiable) classList += " noncopiable";
      htmlLines[currentLineNum - 1].push(`<span class="${classList}" data-token="${encodeURIComponent(t.text)}" tabindex="0" data-token-idx="${i}"${!copiable?' aria-disabled="true"':''}>${escapeHtml(t.text)}</span>`);
    }
  }

  // Create output HTML as lines of <div>
  let outputHtml = "";
  for (let l = 0; l < htmlLines.length; l++) {
    if (!htmlLines[l]) {
      outputHtml += `<div>&nbsp;</div>`;
    } else {
      outputHtml += `<div>${htmlLines[l].join('') || '&nbsp;'}</div>`;
    }
  }
  output.innerHTML = outputHtml;

  // Prepare line numbers HTML: create <div> per line for perfect alignment with lines in output
  // Now using <div class="lnum"> for line numbers, rely solely on block flow
  let lineNumPad = String(numLines).length;
  let lineNumsHtml = "";
  for (let i = 1; i <= numLines; i++) {
    lineNumsHtml += `<div class="lnum">${String(i).padStart(lineNumPad, " ")}</div>`;
  }
  lineNumbersDiv.innerHTML = lineNumsHtml;

  // Sync line number heights with actual rendered line heights
  // This accounts for token padding, borders, and margins
  // Use requestAnimationFrame to ensure DOM has been painted
  requestAnimationFrame(() => {
    syncLineNumberHeights();
  });

  // Store live NodeList of tokens
  tokenElements = Array.from(output.querySelectorAll('.token'));
  tokenCopiableStates = [];
  for (let i = 0; i < tokenElements.length; i++) {
    tokenCopiableStates[i] = !tokenElements[i].classList.contains("noncopiable");
  }
}

// Sync line number heights with actual rendered output line heights
// This accounts for token padding, borders, and margins
function syncLineNumberHeights() {
  const outputLines = output.querySelectorAll('div');
  const lineNumElements = lineNumbersDiv.querySelectorAll('.lnum');
  
  // Match each line number's height to its corresponding output line
  outputLines.forEach((line, index) => {
    if (lineNumElements[index]) {
      // Get the actual rendered height of the line
      const lineHeight = line.getBoundingClientRect().height;
      // Only set height if we got a valid measurement (avoids 0px heights)
      if (lineHeight > 0) {
        lineNumElements[index].style.height = lineHeight + 'px';
        lineNumElements[index].style.minHeight = lineHeight + 'px';
      }
    }
  });
}

// Clipboard display shows after a file has been uploaded
// Displays the most recent copied token, or empty if none copied yet
function updateClipboardDisplay() {
  // Always hide if no file is loaded yet
  if (!fileLoaded) {
    clipboardDisplayDiv.classList.add('hidden');
    clipboardValueSpan.textContent = "";
    return;
  }
  
  // File is loaded - show clipboard box (even if no token copied yet)
  clipboardDisplayDiv.classList.remove('hidden');
  
  // Display the copied token if one exists, otherwise leave empty
  if (lastCopiedToken) {
    clipboardValueSpan.textContent = lastCopiedToken;
  } else {
    clipboardValueSpan.textContent = "";
  }
}

// Event delegation for copying
output.addEventListener('click', function(e) {
  if (e.target.classList.contains('token') && !e.target.classList.contains('noncopiable')) {
    copyTokenSpan(e.target);
  }
});

function copyTokenSpan(tokenSpan) {
  if (tokenSpan.classList.contains('noncopiable')) return;
  const text = decodeURIComponent(tokenSpan.getAttribute('data-token'));
  // Copy to clipboard
  copyTextToClipboard(text);
  // Visually mark as 'copied' for a moment
  tokenSpan.classList.add('copied');
  setTimeout(() => { tokenSpan.classList.remove('copied'); }, 600);
  // Only record/display the latest token
  lastCopiedToken = text;
  updateClipboardDisplay();
  // Update (and focus) current token index for Tab navigation
  if (tokenElements && tokenElements.length) {
    const idx = tokenElements.indexOf(tokenSpan);
    if (idx !== -1) {
      currentTokenIndex = idx;
      tokenElements[currentTokenIndex].focus();
    }
  }
}

// Optionally keep this for fallback browser clipboard copy, but not for display.
function copyTextToClipboard(text) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text);
  } else {
    // Fallback for older browsers
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(textarea);
  }
}

// On Tab/Shift-Tab, skip over noncopiable tokens
document.addEventListener('keydown', function(e) {
  if (!fileLoaded || !tokenElements.length) return;
  // Ignore if a modal/input is focused, except for the main window or tokens
  const active = document.activeElement;
  // Don't intercept key in regex manager
  if (regexManager.contains(active) && !(active.classList && active.classList.contains('token'))) return;

  // Allow in document or when token is focused
  if (
    active === document.body ||
    active === output ||
    (active.classList && active.classList.contains('token'))
  ) {
    // Ignore modifier keys except Shift for focus order
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    // Track pendingTabAdvance: if key is a digit and not currently copying, collect it
    if (/^[0-9]$/.test(e.key)) {
      pendingTabAdvance += e.key;
      // Optionally, provide visual feedback (not implemented)
      e.preventDefault();
      return;
    }

    // Tab or Shift-Tab is pressed: process token advance or reverse and copy
    if (e.key === "Tab") {
      e.preventDefault();
      let advance = 1; // Default is 1
      if (pendingTabAdvance.length > 0) {
        advance = parseInt(pendingTabAdvance, 10);
        if (isNaN(advance) || advance < 1) advance = 1;
      }
      pendingTabAdvance = ""; // Clear buffer after Tab

      let direction = e.shiftKey ? -1 : 1;

      let startIdx = currentTokenIndex;
      // If no token has been copied yet, or index out of range, set startIdx for correct cycling
      if (typeof startIdx !== 'number' || startIdx < 0 || startIdx >= tokenElements.length) {
        startIdx = direction === 1 ? -1 : 0;
      }

      // Now, loop for N copiable tokens
      let nextIdx = startIdx;
      let tokensMoved = 0;
      let len = tokenElements.length;
      while(tokensMoved < advance) {
        let found = false;
        let attempts = 0;
        while(attempts < len) {
          nextIdx += direction;
          if (nextIdx >= len) nextIdx = 0;
          else if (nextIdx < 0) nextIdx = len - 1;

          if (tokenCopiableStates[nextIdx]) {
            found = true;
            break;
          }
          attempts++;
        }
        if (!found) break; // no copiable token found
        tokensMoved++;
      }

      // After all advance steps, nextIdx points at target token
      if(tokenCopiableStates[nextIdx]) {
        const newTokenSpan = tokenElements[nextIdx];
        if (newTokenSpan) {
          copyTokenSpan(newTokenSpan);
          newTokenSpan.focus();
        }
      }
    }

    // For any other key, reset buffer
    // But allow Shift, Backspace and Control keys for navigation
    if (!/^[0-9]$/.test(e.key) && e.key !== "Shift" && e.key !== "Backspace") {
      pendingTabAdvance = "";
    }
  }
});

renderRegexRules();

// Add event listeners for filter buttons
if (applyFilterBtn) {
  applyFilterBtn.addEventListener('click', applyFilter);
}
if (resetFilterBtn) {
  resetFilterBtn.addEventListener('click', resetFilter);
}

// Token splitter functionality
function applyTokenSplitter() {
  if (!fileLoaded || !lastInputFileText) return;
  
  const splitterValue = tokenSplitterInput ? tokenSplitterInput.value.trim() : "\\s+";
  if (splitterValue === '') {
    tokenSplitterPattern = "\\s+";
  } else {
    tokenSplitterPattern = splitterValue;
  }
  
  // Re-render tokens with new splitter
  renderTokens(lastInputFileText);
}

// Apply splitter button
if (applySplitterBtn) {
  applySplitterBtn.addEventListener('click', applyTokenSplitter);
}

// Enter key on splitter input
if (tokenSplitterInput) {
  tokenSplitterInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyTokenSplitter();
    }
  });
}

// Example buttons
if (exampleBtns) {
  exampleBtns.forEach(btn => {
    btn.addEventListener('click', function() {
      const splitter = this.getAttribute('data-splitter');
      if (tokenSplitterInput) {
        tokenSplitterInput.value = splitter;
        applyTokenSplitter();
      }
    });
  });
}

// Ensure clipboard is hidden on page load (before any file is uploaded)
// This is redundant but ensures it's definitely hidden
if (clipboardDisplayDiv) {
  clipboardDisplayDiv.classList.add('hidden');
}
updateClipboardDisplay();

