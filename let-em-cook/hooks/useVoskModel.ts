import AsyncStorage from '@react-native-async-storage/async-storage';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import { useSyncExternalStore } from 'react';
import * as vosk from 'react-native-vosk';
import { unzip } from 'react-native-zip-archive';
import { ModelInfo, ModelStatus, SpeechModel } from '../types/speech';

const MODEL_DIR = FileSystem.documentDirectory + 'vosk-model-fr/';
const ZIP_ASSET = require('../assets/models/vosk_fr.zip');

// ── Cached preferred model (populated from AsyncStorage before first render) ──
let _cachedPreferredModel: SpeechModel = 'android';
export function getCachedPreferredModel(): SpeechModel { return _cachedPreferredModel; }

// ── Singleton state shared across all hook instances ──────────────────
let _status: ModelStatus = 'idle';
let _modelPath: string | null = null;
let _error: string | null = null;
let _isListening = false;
let _loadingRef = false;
const _voiceListeners: { remove: () => void }[] = [];
const _subscribers = new Set<() => void>();
const _readyCallbacks: (() => void)[] = [];

export function getVoskStatus(): ModelStatus { return _status; }

export function whenVoskReady(fn: () => void): () => void {
  if (_status === 'ready') { fn(); return () => {}; }
  _readyCallbacks.push(fn);
  return () => { const i = _readyCallbacks.indexOf(fn); if (i !== -1) _readyCallbacks.splice(i, 1); };
}

function notify() {
  console.log('[useVoskModel] notify() → status=' + _status + ' isListening=' + _isListening + ' subscribers=' + _subscribers.size);
  _subscribers.forEach((fn) => fn());
  if (_status === 'ready') {
    const cbs = _readyCallbacks.splice(0);
    cbs.forEach((cb) => cb());
  }
}

// ── Stable module-level functions ─────────────────────────────────────

async function voskLoad() {
  console.log('[voskLoad] called — status=' + _status + ' _loadingRef=' + _loadingRef);

  // Reset stale flag: can happen if a previous load was interrupted
  if (_loadingRef && _status !== 'loading') {
    console.log('[voskLoad] stale _loadingRef detected, resetting');
    _loadingRef = false;
  }
  if (_loadingRef || _status === 'ready') {
    console.log('[voskLoad] skipping — already loading or ready');
    return;
  }

  _loadingRef = true;
  _status = 'loading';
  _error = null;
  notify();

  try {
    console.log('[voskLoad] checking MODEL_DIR:', MODEL_DIR);
    const dirInfo = await FileSystem.getInfoAsync(MODEL_DIR);
    console.log('[voskLoad] dirInfo.exists=' + dirInfo.exists);

    if (!dirInfo.exists) {
      console.log('[voskLoad] model not on disk — loading asset ZIP');
      const [asset] = await Asset.loadAsync(ZIP_ASSET);
      console.log('[voskLoad] asset loaded, localUri=' + asset.localUri);
      if (!asset.localUri) throw new Error('Asset zip introuvable');
      const zipDest = FileSystem.cacheDirectory + 'vosk-fr.zip';
      console.log('[voskLoad] copying zip to cache:', zipDest);
      await FileSystem.copyAsync({ from: asset.localUri, to: zipDest });
      console.log('[voskLoad] unzipping to MODEL_DIR');
      await unzip(zipDest.replace('file://', ''), MODEL_DIR.replace('file://', ''));
      console.log('[voskLoad] unzip done, deleting zip');
      await FileSystem.deleteAsync(zipDest, { idempotent: true });
      console.log('[voskLoad] zip deleted');
    }

    let cleanPath = MODEL_DIR.replace('file://', '');
    console.log('[voskLoad] checking subfolder model-fr-fr/');
    const subfolderInfo = await FileSystem.getInfoAsync(MODEL_DIR + 'model-fr-fr/');
    console.log('[voskLoad] subfolder exists=' + subfolderInfo.exists);
    if (subfolderInfo.exists) {
      cleanPath = MODEL_DIR.replace('file://', '') + 'model-fr-fr';
    }

    console.log('[voskLoad] calling vosk.loadModel with path:', cleanPath);
    await vosk.loadModel(cleanPath);
    console.log('[voskLoad] vosk.loadModel() resolved — model ready');

    _modelPath = cleanPath;
    _status = 'ready';
  } catch (e: any) {
    console.error('[voskLoad] ERROR:', e?.message ?? e);
    _error = e?.message ?? 'Erreur inconnue';
    _status = 'error';
  } finally {
    _loadingRef = false;
    console.log('[voskLoad] finally — status=' + _status + ' error=' + _error);
    notify();
  }
}

function voskStart(
  onPartial: (text: string) => void,
  onResult: (text: string) => void,
  onError?: (err: string) => void,
) {
  console.log('[voskStart] called — status=' + _status + ' isListening=' + _isListening);

  _voiceListeners.forEach((l) => l.remove());
  _voiceListeners.length = 0;
  console.log('[voskStart] previous listeners removed');

  // Always stop the native recognizer first to guarantee a clean start,
  // regardless of _isListening — handles race where start() promise hasn't
  // resolved yet but native is already running.
  try { vosk.stop(); console.log('[voskStart] native vosk.stop() called'); } catch (e) { console.warn('[voskStart] vosk.stop() threw:', e); }
  if (_isListening) {
    _isListening = false;
    notify();
  }

  console.log('[voskStart] scheduling vosk.start() in 300ms');
  setTimeout(() => {
    console.log('[voskStart] setTimeout fired — calling vosk.start()');
    Promise.resolve(vosk.start())
      .then(() => {
        console.log('[voskStart] vosk.start() resolved → _isListening=true');
        _isListening = true;
        notify();

        _voiceListeners.push(
          vosk.onResult((res: string) => {
            console.log('[voskStart] onResult (partial):', res);
            onPartial(res);
          }),
        );

        _voiceListeners.push(
          vosk.onFinalResult((res: string) => {
            console.log('[voskStart] onFinalResult:', res);
            onResult(res);
            _isListening = false;
            notify();
          }),
        );

        _voiceListeners.push(
          vosk.onError((err: string) => {
            console.error('[voskStart] onError:', err);
            onError?.(String(err));
            _isListening = false;
            notify();
          }),
        );

        console.log('[voskStart] all listeners registered');
      })
      .catch((e: any) => {
        console.error('[voskStart] vosk.start() rejected:', e?.message ?? e);
        onError?.(e?.message ?? 'Impossible de démarrer');
      });
  }, 300);
}

function voskStop() {
  console.log('[voskStop] called — status=' + _status + ' isListening=' + _isListening);
  // Only call native stop if the model is loaded — calling it on an
  // uninitialised recogniser causes a native crash that blocks all
  // subsequent native calls.
  if (_status === 'ready' || _isListening) {
    try { vosk.stop(); console.log('[voskStop] native vosk.stop() called'); } catch (e) { console.warn('[voskStop] vosk.stop() threw:', e); }
  } else {
    console.log('[voskStop] skipping native stop (status=' + _status + ')');
  }
  _voiceListeners.forEach((l) => l.remove());
  _voiceListeners.length = 0;
  if (_isListening) {
    _isListening = false;
    notify();
  }
}

function voskUnload() {
  console.log('[voskUnload] called — status=' + _status);
  voskStop();
  _loadingRef = false;
  _status = 'idle';
  _modelPath = null;
  _error = null;
  notify();
}

async function voskReset() {
  console.log('[voskReset] called — status=' + _status);
  voskStop();
  _loadingRef = false; // Must reset or the next voskLoad() call returns immediately
  try {
    console.log('[voskReset] deleting MODEL_DIR:', MODEL_DIR);
    await FileSystem.deleteAsync(MODEL_DIR, { idempotent: true });
    console.log('[voskReset] MODEL_DIR deleted');
  } catch (e) {
    console.warn('[voskReset] delete failed:', e);
  }
  _status = 'idle';
  _modelPath = null;
  _error = null;
  console.log('[voskReset] state reset to idle');
  notify();
}

// ── Auto-load at app start if vosk was previously selected ────────────
console.log('[useVoskModel] module loaded — checking AsyncStorage for saved model');
AsyncStorage.getItem('speech_model').then((savedModel) => {
  console.log('[useVoskModel] saved speech_model=' + savedModel);
  if (savedModel === 'vosk' || savedModel === 'android') {
    _cachedPreferredModel = savedModel as SpeechModel;
  }
  if (savedModel === 'vosk') {
    console.log('[useVoskModel] auto-loading Vosk at app start');
    voskLoad();
  }
}).catch((e) => { console.warn('[useVoskModel] AsyncStorage error:', e); });

// ── External store subscription (stable module-level function) ────────

function subscribeVosk(cb: () => void): () => void {
  _subscribers.add(cb);
  return () => _subscribers.delete(cb);
}

// ── Hook ──────────────────────────────────────────────────────────────

export function useVoskModel() {
  const status     = useSyncExternalStore(subscribeVosk, () => _status);
  const isListening = useSyncExternalStore(subscribeVosk, () => _isListening);
  const error      = useSyncExternalStore(subscribeVosk, () => _error);
  const modelPath  = useSyncExternalStore(subscribeVosk, () => _modelPath);

  const info: ModelInfo = {
    name: 'Vosk fr-FR',
    version: '0.22',
    size: '~42 MB',
    files: ['am/', 'conf/', 'graph/', 'ivector/'],
    status,
    errorMessage: error ?? undefined,
    loadedPath: modelPath ?? undefined,
  };

  return {
    load: voskLoad,
    unload: voskUnload,
    reset: voskReset,
    start: voskStart,
    stop: voskStop,
    isListening,
    modelPath,
    status,
    error,
    info,
  };
}
