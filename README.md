# HackerAi

A static chat page that uses the browser's built-in on-device language model. **No OpenRouter/OpenAI keys, accounts, inference APIs, or app backend are required.** Conversation history is kept in this browser's `localStorage`.

## Browser requirements

The page uses the browser Prompt API (`LanguageModel`). Current support is limited to compatible desktop Google Chrome builds/devices, and availability depends on the browser, operating system, and hardware. Other browsers may report that on-device AI is unavailable.

1. Serve this repository over HTTPS (GitHub Pages works after enabling it under **Settings → Pages → Deploy from a branch → `main` → `/ (root)`**), or use `http://localhost` for local development.
2. Open the site in a supported browser and send a message. If the browser needs its model, it will begin its own initial model download and show progress. The model download is managed by the browser, not this website, and may require several gigabytes of disk space and a compatible device.
3. After the model is available, inference runs on the device. The website does not send prompts or conversation content to OpenAI, OpenRouter, or any other model service. The browser may need internet access for its one-time model download and browser updates.

If the browser reports **On-device AI not supported** or **unavailable**, this app cannot generate general LLM answers in that browser. Try a supported desktop Chrome device with the Prompt API enabled and sufficient resources. There is intentionally no API-key fallback.

## Privacy and storage

The app makes no application-level network requests. Chat history is saved locally in `localStorage`; clear this site's browser storage to erase it. The browser's built-in model/session may have its own browser-managed storage and lifecycle. Do not use this page as a substitute for a privacy/security review of your browser configuration.

## Local preview

Open the page from a local static server (or `http://localhost`). The Prompt API requires a secure context, so directly opening the HTML as a `file://` URL may not expose the browser feature.
