# HackerAi

A static chat page that runs a compact language model locally in the browser using Transformers.js and WebAssembly. It does not use OpenAI, OpenRouter, an inference API, API keys, or a server.

## Browser and network requirements

The app is designed for modern browsers with JavaScript modules and WebAssembly. It uses a CPU/WASM backend rather than the browser-specific Prompt API or requiring WebGPU, so it should work in a much broader range of browsers. No web app can guarantee support in every old, restricted, or unusual browser; HTTPS, a working WebAssembly implementation, enough memory, and outbound access for initial downloads are required.

On first use, the page downloads the Transformers.js runtime from jsDelivr and the quantized `onnx-community/SmolLM2-135M-Instruct-ONNX-MHA` model files from Hugging Face. The browser caches these files for later use. Initial download and inference may be slow, especially on phones or older devices. If either asset host is blocked, loading fails with an error in the chat.

**Prompts and responses are processed locally**; the app does not send conversation text to an inference service. Chat history stays in this browser's `localStorage`; use the × button beside a chat in the sidebar to delete that chat. Model/runtime downloads are external static assets, not a hosted inference API. The compact model is much less capable than large cloud models.

## Publish on GitHub Pages

Enable Pages in **Settings → Pages → Deploy from a branch**, select `main` and `/ (root)`, then save. The expected site URL is `https://soccerkid8452.github.io/HackerAi/`.

## Local preview

Serve the repository root over HTTPS or from `http://localhost` with any static file server. The model loads only after the visitor sends the first message.
