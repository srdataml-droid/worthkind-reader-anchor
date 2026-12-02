import {mkdir,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
for(const [source,target] of [
 ['node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.mjs','public/voice-packs/onnx/ort-wasm-simd-threaded.mjs'],
 ['node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm','public/voice-packs/onnx/ort-wasm-simd-threaded.wasm'],
 ['node_modules/piper-tts-web/dist/piper/piper_phonemize.wasm','public/voice-packs/piper-runtime/piper_phonemize.wasm'],
 ['node_modules/piper-tts-web/dist/piper/piper_phonemize.data','public/voice-packs/piper-runtime/piper_phonemize.data']
]){
 const dest=resolve(target);await mkdir(resolve(dest,'..'),{recursive:true});await copyFile(resolve(source),dest);
}
console.log('Offline Piper import runtime packaged.');
