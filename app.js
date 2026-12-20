(() => {
  'use strict';

  // q4 ONNX weights compatible with the Transformers.js text-generation pipeline.
  // Sizes are approximate total model-weight downloads (including external ONNX data files).
  const MODELS = {
    auto: { id: 'onnx-community/SmolLM2-135M-Instruct-ONNX-MHA', label: 'Auto · SmolLM2 135M', size: '~182 MB', sizeGB: 0.182, code: false },
    smol: { id: 'onnx-community/SmolLM2-135M-Instruct-ONNX-MHA', label: 'SmolLM2 Instruct · 135M', size: '~182 MB', sizeGB: 0.182, code: false },
    qwen2: { id: 'onnx-community/Qwen2-0.5B-Instruct-ONNX', label: 'Qwen2 Instruct · 0.5B', size: '~769 MB', sizeGB: 0.769, code: false },
    qwen25: { id: 'onnx-community/Qwen2.5-0.5B-Instruct', label: 'Qwen2.5 Instruct · 0.5B', size: '~786 MB', sizeGB: 0.786, code: false },
    gemma3: { id: 'onnx-community/gemma-3-1b-it-ONNX-GQA', label: 'Gemma 3 Instruct · 1B', size: '~859 MB', sizeGB: 0.859, code: false },
    coder05: { id: 'onnx-community/Qwen2.5-Coder-0.5B-Instruct', label: 'Qwen2.5-Coder · 0.5B', size: '~862 MB', sizeGB: 0.862, code: true },
    vero: { id: 'MagmaStudios/VERO-Spark-Instruct-ONNX', label: 'VERO Spark Instruct · 1.12B', size: '~974 MB', sizeGB: 0.974, code: false },
    llama1: { id: 'onnx-community/Llama-3.2-1B-Instruct-ONNX', label: 'Llama 3.2 Instruct · 1B', size: '~1.69 GB', sizeGB: 1.69, code: false },
    qwen15: { id: 'onnx-community/Qwen2.5-1.5B-Instruct', label: 'Qwen2.5 Instruct · 1.5B', size: '~1.79 GB', sizeGB: 1.79, code: false },
    coder15: { id: 'onnx-community/Qwen2.5-Coder-1.5B-Instruct', label: 'Qwen2.5-Coder · 1.5B', size: '~1.92 GB', sizeGB: 1.92, code: true },
    granite2: { id: 'onnx-community/granite-3.0-2b-instruct', label: 'Granite 3 Instruct · 2B', size: '~1.93 GB', sizeGB: 1.93, code: false },
    coder3: { id: 'onnx-community/Qwen2.5-Coder-3B-Instruct', label: 'Qwen2.5-Coder · 3B', size: '~3.19 GB', sizeGB: 3.19, code: true },
    llama3: { id: 'onnx-community/Llama-3.2-3B-Instruct-ONNX', label: 'Llama 3.2 Instruct · 3B', size: '~3.40 GB', sizeGB: 3.40, code: false }
  };
  // Model/runtime files are downloaded, but prompts are never sent to an inference API.
  const SYSTEM_PROMPT = 'You are a capable coding assistant. Follow the user request directly. If asked for a complete program, provide complete, runnable code rather than an outline or placeholders. For a single-file HTML game, put all HTML, CSS, and JavaScript in one self-contained HTML code block; keep it compact but complete so it fits the response limit. Do not claim that code is available elsewhere; write it. Be concise outside the code and never invent an inability to help with ordinary benign coding tasks. You do not have web access or external tools.';
  const $ = id => document.getElementById(id);
  const els = {
    messages: $('messages'), prompt: $('prompt'), send: $('sendButton'), stop: $('stopButton'),
    form: $('composer'), chatList: $('chatList'), sidebar: $('sidebar'), modelSelect: $('modelSelect'),
    status: $('modelStatus'), sidebarStatus: $('sidebarStatus')
  };
  const storage = { chats: 'hackerai.chats', active: 'hackerai.activeChat' };
  let chats = loadChats();
  let activeId = localStorage.getItem(storage.active);
  let model = null;
  let loadedModelId = null;
  let loadedModelLabel = null;
  let modelPromise = null;
  let transformers = null;
  let activeStopper = null;
  let activeRun = null;
  const confirmedLargeModels = new Set();

  function loadChats() {
    try {
      const value = JSON.parse(localStorage.getItem(storage.chats) || '[]');
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  }
  function persist() {
    localStorage.setItem(storage.chats, JSON.stringify(chats));
    if (activeId) localStorage.setItem(storage.active, activeId);
    else localStorage.removeItem(storage.active);
    renderChatList();
  }
  function activeChat() { return chats.find(chat => chat.id === activeId); }
  function showStatus(text, state = '') {
    [els.status, els.sidebarStatus].forEach(el => {
      el.textContent = text;
      el.className = 'model-status' + (state ? ' ' + state : '');
    });
  }
  function selectedModel() { return MODELS[els.modelSelect.value] || MODELS.auto; }
  function checkSupport() {
    if (typeof WebAssembly === 'undefined' || !('WebAssembly' in window)) {
      showStatus('This browser lacks WebAssembly support', 'warn');
      return false;
    }
    const choice = selectedModel();
    showStatus(model && loadedModelId === choice.id ? choice.label + ' ready · local' : choice.label + ' downloads on first use', 'ready');
    return true;
  }
  async function loadModel(choice) {
    if (model && loadedModelId === choice.id) {
      loadedModelLabel = choice.label;
      return model;
    }
    if (modelPromise) return modelPromise;
    if (!checkSupport()) throw new Error('This browser does not support WebAssembly, which the local model needs.');
    if (model) {
      const previous = model;
      model = null;
      loadedModelId = null;
      loadedModelLabel = null;
      try { await previous.model?.dispose?.(); } catch { /* release best-effort */ }
    }
    showStatus('Loading ' + choice.label + ' locally… first download may take a while', '');
    modelPromise = import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/+esm').then(library => {
      transformers = library;
      return library.pipeline('text-generation', choice.id, {
        device: 'wasm',
        dtype: 'q4',
        progress_callback(progress) {
          if (progress?.status === 'progress' && Number.isFinite(progress.progress)) {
            showStatus('Downloading ' + choice.label + ' · ' + Math.round(progress.progress) + '%', '');
          } else if (progress?.status === 'done') {
            showStatus('Preparing ' + choice.label + '…', '');
          }
        }
      });
    }).then(loaded => {
      model = loaded;
      loadedModelId = choice.id;
      loadedModelLabel = choice.label;
      modelPromise = null;
      showStatus(choice.label + ' ready · local', 'ready');
      return model;
    }).catch(error => {
      modelPromise = null;
      showStatus('Could not load ' + choice.label + ' · check connection/storage', 'warn');
      throw new Error('Could not download or initialize ' + choice.label + ': ' + (error.message || String(error)));
    });
    return modelPromise;
  }
  function createChat() {
    const chat = { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), title: 'New chat', messages: [] };
    chats.unshift(chat);
    activeId = chat.id;
    persist();
    renderMessages();
    closeSidebar();
  }
  function ensureChat() { if (!activeChat()) createChat(); return activeChat(); }
  function deleteChat(chatId) {
    if (activeId === chatId && activeRun) {
      activeRun.stopped = true;
      activeStopper?.interrupt();
    }
    chats = chats.filter(chat => chat.id !== chatId);
    if (activeId === chatId) activeId = chats[0]?.id || null;
    persist();
    renderMessages();
    $('newChat').focus();
  }
  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }
  function safeFormat(text) {
    return escapeHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }
  function appendMessageElement(message) {
    const row = document.createElement('article');
    row.className = 'message ' + message.role;
    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = message.role === 'user' ? 'You' : 'H';
    const body = document.createElement('div');
    body.className = 'content' + (message.error ? ' error' : '');
    body.innerHTML = safeFormat(message.content || '');
    row.append(avatar, body);
    els.messages.querySelector('.thread')?.append(row);
    return { row, body };
  }
  function renderMessages() {
    const chat = activeChat();
    if (!chat || !chat.messages.length) {
      els.messages.innerHTML = '<div class="empty"><div><h1>How can I help?</h1><div>Your prompts stay on this device. The local model downloads on first use.</div></div></div>';
      return;
    }
    els.messages.innerHTML = '<div class="thread"></div>';
    chat.messages.forEach(appendMessageElement);
    els.messages.scrollTop = els.messages.scrollHeight;
  }
  function renderChatList() {
    els.chatList.innerHTML = '';
    chats.forEach(chat => {
      const entry = document.createElement('div');
      entry.className = 'chat-entry' + (chat.id === activeId ? ' active' : '');
      const title = chat.title || 'New chat';
      const openButton = document.createElement('button');
      openButton.type = 'button';
      openButton.className = 'chat-row';
      openButton.textContent = title;
      openButton.title = title;
      openButton.onclick = () => {
        activeId = chat.id;
        persist();
        renderMessages();
        closeSidebar();
      };
      const deleteButton = document.createElement('button');
      deleteButton.type = 'button';
      deleteButton.className = 'delete-chat';
      deleteButton.textContent = '×';
      deleteButton.title = 'Delete chat';
      deleteButton.setAttribute('aria-label', 'Delete chat: ' + title);
      deleteButton.onclick = event => {
        event.stopPropagation();
        if (window.confirm('Delete “' + title + '”? This cannot be undone.')) deleteChat(chat.id);
      };
      entry.append(openButton, deleteButton);
      els.chatList.append(entry);
    });
  }
  function addStoredMessage(chat, message) { chat.messages.push(message); persist(); }
  function updateButtons(busy) {
    els.send.hidden = busy;
    els.stop.hidden = !busy;
    els.send.disabled = busy;
    els.modelSelect.disabled = busy;
  }
  function resizePrompt() {
    els.prompt.style.height = 'auto';
    els.prompt.style.height = Math.min(els.prompt.scrollHeight, 190) + 'px';
  }
  function closeSidebar() { els.sidebar.classList.remove('open'); }

  async function sendMessage(text) {
    const choice = selectedModel();
    if (choice.sizeGB >= 1 && !confirmedLargeModels.has(choice.id)) {
      const accepted = window.confirm(choice.label + ' downloads about ' + choice.size + ' of model weights and can require substantially more free memory while running. Prompts stay on this device. Continue?');
      if (!accepted) return;
      confirmedLargeModels.add(choice.id);
    }
    const chat = ensureChat();
    if (chat.messages.length === 0) chat.title = text.trim().slice(0, 44) || 'New chat';
    addStoredMessage(chat, { role: 'user', content: text });
    renderMessages();
    els.prompt.value = '';
    resizePrompt();
    const assistant = { role: 'assistant', content: '' };
    addStoredMessage(chat, assistant);
    renderMessages();
    const bubble = els.messages.querySelector('.thread .message:last-child .content');
    const run = { stopped: false };
    activeRun = run;
    updateButtons(true);
    try {
      const generator = await loadModel(choice);
      if (run.stopped) throw new DOMException('Stopped', 'AbortError');
      const history = chat.messages
        .filter(message => message.content && !(message.role === 'assistant' && message === assistant))
        .slice(-8)
        .map(message => ({ role: message.role, content: message.content }));
      const input = [{ role: 'system', content: SYSTEM_PROMPT }, ...history];
      const stopper = new transformers.InterruptableStoppingCriteria();
      activeStopper = stopper;
      const streamer = new transformers.TextStreamer(generator.tokenizer, {
        skip_prompt: true,
        skip_special_tokens: true,
        callback_function(chunk) {
          if (run.stopped) return;
          assistant.content += chunk;
          if (bubble) bubble.innerHTML = safeFormat(assistant.content);
          els.messages.scrollTop = els.messages.scrollHeight;
          persist();
        }
      });
      await generator(input, {
        max_new_tokens: choice.code ? (choice.sizeGB >= 1.5 ? 1800 : 900) : 512,
        do_sample: false,
        streamer,
        stopping_criteria: stopper
      });
      if (run.stopped && !assistant.content) assistant.content = 'Generation stopped.';
      else if (!assistant.content) assistant.content = '(No response content.)';
      persist();
      renderMessages();
    } catch (error) {
      if (error.name === 'AbortError' || run.stopped) {
        if (!assistant.content) assistant.content = 'Generation stopped.';
        persist();
        renderMessages();
      } else {
        assistant.content = '**Error:** ' + (error.message || String(error));
        assistant.error = true;
        persist();
        renderMessages();
      }
    } finally {
      activeRun = null;
      activeStopper = null;
      updateButtons(false);
      if (model) showStatus((loadedModelLabel || 'Local model') + ' ready · local', 'ready');
    }
  }

  els.form.addEventListener('submit', event => {
    event.preventDefault();
    const text = els.prompt.value.trim();
    if (text && !activeRun) sendMessage(text);
  });
  els.prompt.addEventListener('input', resizePrompt);
  els.prompt.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      els.form.requestSubmit();
    }
  });
  $('newChat').onclick = createChat;
  $('settingsButton').onclick = checkSupport;
  els.modelSelect.addEventListener('change', () => {
    const choice = selectedModel();
    showStatus(model && loadedModelId === choice.id ? choice.label + ' ready · local' : choice.label + ' downloads on first use', 'ready');
  });
  $('mobileMenu').onclick = () => els.sidebar.classList.toggle('open');
  $('stopButton').onclick = () => {
    if (activeRun) activeRun.stopped = true;
    activeStopper?.interrupt();
  };

  renderChatList();
  if (activeChat()) renderMessages();
  else if (chats.length) {
    activeId = chats[0].id;
    renderMessages();
  } else renderMessages();
  checkSupport();
})();
