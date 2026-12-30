
import { env } from "@huggingface/transformers";
import { findSemanticEvidence } from "./semantic.mjs";

// Browser runtime configuration
env.allowLocalModels = true;
env.allowRemoteModels = false;
env.useBrowserCache = false;

env.localModelPath = chrome.runtime.getURL("models/");

env.backends.onnx.wasm.numThreads = 1;

env.backends.onnx.wasm.wasmPaths =
    chrome.runtime.getURL("runtime/");

// Expose semantic matching for browser testing
globalThis.sourceTraceSemantic = findSemanticEvidence;

console.log("SourceTrace: Browser semantic engine loaded.");
