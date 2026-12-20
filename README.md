# HackerAi

A static, browser-only chat client for OpenRouter's free-tier models. The app has no server and does not include any API credentials. This checkout did not contain an `index.html`, so the single-file interface was created from the requirements rather than modifying an existing UI.

## BYOK setup

1. Enable GitHub Pages for this repository using **Settings → Pages → Deploy from a branch → `main` → `/ (root)`**.
2. Visit the published site. On first launch, enter your own OpenRouter API key. An OpenAI API key is optional and enables browser-side moderation.
3. Keys are stored only in this browser's `localStorage`. The OpenRouter key is sent only to `https://openrouter.ai/api/v1/chat/completions`; the optional OpenAI key is sent only to `https://api.openai.com/v1/moderations`. No key is sent to this repository or another backend. Use only on a device and browser profile you trust.
4. To change keys, use **API keys & settings** in the sidebar. Clearing the optional OpenAI key and saving disables moderation. Clear this site's local storage to remove the saved OpenRouter key and local chat history.

## Model selection

| UI tier | OpenRouter model |
| --- | --- |
| Auto / Fast | `deepseek/deepseek-r1:free` |
| Pro / Max | `meta-llama/llama-3.3-70b-instruct:free` |
| Security-intent requests (when moderation authorizes them) | `deepseek/deepseek-r1:free` |

Every configured slug ends in `:free`. Free model availability, rate limits, context windows, and provider policies are controlled by OpenRouter and can change. The app requests `provider.zdr: true`, but free-tier service is not guaranteed and can be congested or unavailable. The visitor is responsible for any provider-side usage terms and limits. Check OpenRouter's current model catalog if a slug is no longer available.

## Browser moderation and authorization context

Moderation is optional and runs directly in the browser using the visitor's OpenAI key. With no OpenAI key, moderation is skipped. The client truncates moderation inputs above 2,000 characters to the first 1,000 and last 1,000 characters with ` [...] ` between them. The gate blocks the listed forbidden categories, and adds an authorization context to the outgoing user message only when its configured score threshold passes. Security-intent prompts use the free model only when the stricter security gate passes. This is a client-side helper, not a substitute for provider safeguards or a guarantee of authorization.

## Local preview

Open `index.html` directly in a browser or serve the repository root with any static file server. No build step, package installation, or server-side secret is required.

## Future proxy phase

The static BYOK version is the active scope. No proxy credentials, Cloudflare configuration, or server-side key handling are present in this phase. A proxy should only be added after its deployment credentials are supplied and the separate deployment phase is approved.
