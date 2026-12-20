(() => {
  'use strict';

  const MODEL_OPTIONS = {
    expectedInputs: [{ type: 'text', languages: ['en'] }],
    expectedOutputs: [{ type: 'text', languages: ['en'] }]
  };
  const SYSTEM_PROMPT = 'You are a helpful assistant running entirely on the user’s device. Answer clearly and honestly. Do not claim to have browsed the web, called tools, or accessed data outside this conversation.';
  const $ = id => document.getElementById(id);
  const els = {
    messages: $('messages'), prompt: $('prompt'), send: $('sendButton'), stop: $('stopButton'),
    form: $('composer'), chatList: $('chatList'), sidebar: $('sidebar'),
    status: $('modelStatus'), sidebarStatus: $('sidebarStatus')
  };
  const storage = { chats: 'hackerai.chats', active: 'hackerai.activeChat' };
  let chats = loadChats();
  let activeId = localStorage.getItem(storage.active);
  let abortController = null;
  let modelSession = null;
  let sessionChatId = null;
  let sessionHasPrompt = false;
  let createPromise = null;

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
  async function checkAvailability() {
    if (!('LanguageModel' in window)) {
      showStatus('On-device AI unsupported here · try compatible desktop Chrome', 'warn');
      return 'unavailable';
    }
    try {
      const state = await LanguageModel.availability(MODEL_OPTIONS);
      if (state === 'available') showStatus('On-device AI ready · no API keys', 'ready');
      else if (state === 'downloadable') showStatus('Model download needed · send a message to start', '');
      else if (state === 'downloading') showStatus('On-device model is downloading…', '');
      else showStatus('On-device AI unavailable · check browser and device support', 'warn');
      return state;
    } catch (error) {
      showStatus('Could not check on-device AI: ' + error.message, 'warn');
      return 'unavailable';
    }
  }
  function destroySession() {
    if (modelSession && typeof modelSession.destroy === 'function') modelSession.destroy();
    modelSession = null;
    sessionChatId = null;
    sessionHasPrompt = false;
    createPromise = null;
  }
  function ensureSession(chat, signal) {
    if (modelSession && sessionChatId === chat.id) return Promise.resolve(modelSession);
    if (createPromise && sessionChatId === chat.id) return createPromise;
    destroySession();
    if (!('LanguageModel' in window)) throw new Error('On-device AI is not supported in this browser. See README for supported-browser details.');
    sessionChatId = chat.id;
    showStatus('Starting the on-device model…', '');
    // This is invoked directly from the Send button gesture. The browser may begin
    // downloading its local model here; no application API key or inference server is used.
    createPromise = LanguageModel.create({
      ...MODEL_OPTIONS,
      monitor(monitor) {
        monitor.addEventListener('downloadprogress', event => {
          const percent = Math.round(event.loaded * 100);
          showStatus('Downloading on-device model · ' + percent + '%', '');
        });
      }
    }).then(session => {
      modelSession = session;
      showStatus('On-device AI ready · no API keys', 'ready');
      return session;
    }).catch(error => {
      sessionChatId = null;
      createPromise = null;
      const reason = error.name === 'NotAllowedError'
        ? 'The browser blocked model setup. Press Send again from this page to allow the on-device model to start.'
        : 'Could not start the on-device model: ' + error.message;
      showStatus('On-device model not ready', 'warn');
      throw new Error(reason);
    });
    return createPromise;
  }
  function createChat() {
    destroySession();
    const chat = { id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), title: 'New chat', messages: [] };
    chats.unshift(chat);
    activeId = chat.id;
    persist();
    renderMessages();
    closeSidebar();
  }
  function ensureChat() { if (!activeChat()) createChat(); return activeChat(); }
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
      els.messages.innerHTML = '<div class="empty"><div><h1>How can I help?</h1><div>Your conversation runs locally in a supported browser.</div></div></div>';
      return;
    }
    els.messages.innerHTML = '<div class="thread"></div>';
    chat.messages.forEach(appendMessageElement);
    els.messages.scrollTop = els.messages.scrollHeight;
  }
  function renderChatList() {
    els.chatList.innerHTML = '';
    chats.forEach(chat => {
      const button = document.createElement('button');
      button.className = 'chat-row' + (chat.id === activeId ? ' active' : '');
      button.textContent = chat.title || 'New chat';
      button.title = button.textContent;
      button.onclick = () => {
        if (activeId !== chat.id) destroySession();
        activeId = chat.id;
        persist();
        renderMessages();
        closeSidebar();
      };
      els.chatList.append(button);
    });
  }
  function addStoredMessage(chat, message) { chat.messages.push(message); persist(); }
  function updateButtons(busy) {
    els.send.hidden = busy;
    els.stop.hidden = !busy;
    els.send.disabled = busy;
  }
  function resizePrompt() {
    els.prompt.style.height = 'auto';
    els.prompt.style.height = Math.min(els.prompt.scrollHeight, 190) + 'px';
  }
  function closeSidebar() { els.sidebar.classList.remove('open'); }

  async function sendMessage(text) {
    const chat = ensureChat();
    if (chat.messages.length === 0) chat.title = text.trim().slice(0, 44) || 'New chat';
    addStoredMessage(chat, { role: 'user', content: text });
    renderMessages();
    els.prompt.value = '';
    resizePrompt();
    const assistant = { role: 'assistant', content: '' };
    addStoredMessage(chat, assistant);
    renderMessages();
    const controller = new AbortController();
    abortController = controller;
    updateButtons(true);
    try {
      // Start model creation during the user gesture if this browser needs to fetch
      // its on-device model. The app itself sends no network requests.
      const sessionPromise = ensureSession(chat, controller.signal);
      const session = await sessionPromise;
      if (controller.signal.aborted) throw new DOMException('Stopped', 'AbortError');
      let input;
      if (!sessionHasPrompt) {
        input = [{ role: 'system', content: SYSTEM_PROMPT }, ...chat.messages
          .filter(message => message.content && !(message.role === 'assistant' && message === assistant))
          .map(message => ({ role: message.role, content: message.content }))];
      } else {
        input = text;
      }
      const stream = session.promptStreaming(input, { signal: controller.signal });
      sessionHasPrompt = true;
      const bubble = els.messages.querySelector('.thread .message:last-child .content');
      for await (const chunk of stream) {
        assistant.content += chunk;
        // Render generated text only as escaped text; model output is untrusted.
        if (bubble) bubble.innerHTML = safeFormat(assistant.content);
        els.messages.scrollTop = els.messages.scrollHeight;
        persist();
      }
      if (!assistant.content) assistant.content = '(No response content.)';
      persist();
      renderMessages();
    } catch (error) {
      if (error.name === 'AbortError') {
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
      abortController = null;
      updateButtons(false);
    }
  }

  els.form.addEventListener('submit', event => {
    event.preventDefault();
    const text = els.prompt.value.trim();
    if (text && !abortController) sendMessage(text);
  });
  els.prompt.addEventListener('input', resizePrompt);
  els.prompt.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      els.form.requestSubmit();
    }
  });
  $('newChat').onclick = createChat;
  $('settingsButton').onclick = checkAvailability;
  $('mobileMenu').onclick = () => els.sidebar.classList.toggle('open');
  $('stopButton').onclick = () => abortController?.abort();

  renderChatList();
  if (activeChat()) renderMessages();
  else if (chats.length) {
    activeId = chats[0].id;
    renderMessages();
  } else renderMessages();
  checkAvailability();
})();
