# HackerAi

A static chat page that runs language models locally in the browser using Transformers.js and WebAssembly. It does not use OpenAI, OpenRouter, an inference API, API keys, or a server.

## Browser, models, and downloads

The app uses the CPU/WASM backend rather than the browser-specific Prompt API or requiring WebGPU, so it works in a broader range of modern browsers. HTTPS, JavaScript modules, WebAssembly, sufficient free memory, and internet access for first-time downloads are required; support cannot be guaranteed in every old, restricted, or unusual browser.

The model picker is ordered by approximate q4 model-weight download size, smallest first. **Auto** selects the smallest model, SmolLM2 135M, to favor compatibility. The ten additional model choices are marked **new** below. Sizes are approximate weight-file downloads from the listed ONNX repositories; some models store weights across multiple ONNX sidecar files. Tokenizer/config files and the Transformers.js runtime add a small amount, and the browser may cache the files.

| Model | Approx. q4 weights |
| --- | ---: |
| SmolLM2 Instruct · 135M (existing; Auto choice) | 182 MB |
| Qwen2 Instruct · 0.5B (new) | 769 MB |
| Qwen2.5 Instruct · 0.5B (new) | 786 MB |
| Gemma 3 Instruct · 1B (new) | 859 MB |
| Qwen2.5-Coder · 0.5B (new) | 862 MB |
| VERO Spark Instruct · 1.12B (new) | 974 MB |
| Llama 3.2 Instruct · 1B (new) | 1.69 GB |
| Qwen2.5 Instruct · 1.5B (new) | 1.79 GB |
| Qwen2.5-Coder · 1.5B (existing; coding-focused) | 1.92 GB |
| Granite 3 Instruct · 2B (new) | 1.93 GB |
| Qwen2.5-Coder · 3B (new) | 3.19 GB |
| Llama 3.2 Instruct · 3B (new) | 3.40 GB |

The app asks before downloading models with weights around 1 GB or larger. Peak RAM use can be substantially higher than the on-disk download size; the largest models may not fit or run well on phones and low-memory devices. Even the smallest model needs memory to initialize. Code-tuned options allow longer responses for complete examples. Models can differ in capability, behavior, and license; review each model card before use.

The selected model weights and the Transformers.js runtime are downloaded from Hugging Face and jsDelivr on first use. The model menu’s sizes cover q4 weights, not the runtime. If either asset host is blocked, loading fails with an error in the chat.

**Prompts and responses are processed locally**; conversation text is not sent to an inference service. Chat history stays in this browser's `localStorage`; use the × button beside a chat in the sidebar to delete that chat. Model/runtime downloads are external static assets, not a hosted inference API.

### Model sources

- [SmolLM2 135M ONNX](https://huggingface.co/onnx-community/SmolLM2-135M-Instruct-ONNX-MHA)
- [Qwen2 0.5B ONNX](https://huggingface.co/onnx-community/Qwen2-0.5B-Instruct-ONNX)
- [Qwen2.5 0.5B Instruct ONNX](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct)
- [Gemma 3 1B ONNX GQA](https://huggingface.co/onnx-community/gemma-3-1b-it-ONNX-GQA)
- [Qwen2.5-Coder 0.5B ONNX](https://huggingface.co/onnx-community/Qwen2.5-Coder-0.5B-Instruct)
- [VERO Spark Instruct ONNX](https://huggingface.co/MagmaStudios/VERO-Spark-Instruct-ONNX)
- [Llama 3.2 1B ONNX](https://huggingface.co/onnx-community/Llama-3.2-1B-Instruct-ONNX)
- [Helium 1 Preview 2B ONNX](https://huggingface.co/onnx-community/helium-1-preview-2b-ONNX)
- [Qwen2.5 1.5B Instruct ONNX](https://huggingface.co/onnx-community/Qwen2.5-1.5B-Instruct)
- [Qwen2.5-Coder 1.5B ONNX](https://huggingface.co/onnx-community/Qwen2.5-Coder-1.5B-Instruct)
- [Granite 3 2B ONNX](https://huggingface.co/onnx-community/granite-3.0-2b-instruct)
- [Qwen2.5-Coder 3B ONNX](https://huggingface.co/onnx-community/Qwen2.5-Coder-3B-Instruct)
- [Llama 3.2 3B ONNX](https://huggingface.co/onnx-community/Llama-3.2-3B-Instruct-ONNX)

## Publish on GitHub Pages

Enable Pages in **Settings → Pages → Deploy from a branch**, select `main` and `/ (root)`, then save. The expected site URL is `https://soccerkid8452.github.io/HackerAi/`.

## Local preview

Serve the repository root over HTTPS or from `http://localhost` with any static file server. The model loads only after the visitor sends the first message.
