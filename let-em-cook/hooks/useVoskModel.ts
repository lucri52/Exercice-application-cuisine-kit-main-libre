import AsyncStorage from '@react-native-async-storage/async-storage';
import { Asset } from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
import { useSyncExternalStore } from 'react';
// module TurboModule natif — accès direct aux méthodes et événements Vosk (onResult, onFinalResult...)
import NativeVosk from 'react-native-vosk/src/NativeVosk';
import { unzip } from 'react-native-zip-archive';
import { ModelInfo, ModelStatus, SpeechModel } from '../types/speech';

const MODEL_DIR = FileSystem.documentDirectory + 'vosk-model-fr/';
const ZIP_ASSET = require('../assets/models/vosk_fr.zip');

// ── Cached preferred model (populated from AsyncStorage before first render) ──
let _cachedPreferredModel: SpeechModel = 'android';
export function getCachedPreferredModel(): SpeechModel { return _cachedPreferredModel; }
export function setCachedPreferredModel(model: SpeechModel): void { _cachedPreferredModel = model; }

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

// exécute fn dès que le modèle est ready, ou immédiatement s'il l'est déjà ; retourne une fonction d'annulation
export function whenVoskReady(fn: () => void): () => void {
  if (_status === 'ready') { fn(); return () => {}; }
  _readyCallbacks.push(fn);
  return () => { const i = _readyCallbacks.indexOf(fn); if (i !== -1) _readyCallbacks.splice(i, 1); };
}

// notifie les abonnés et vide la file des callbacks "onReady" si le modèle vient de passer à ready
function notify() {
  console.log('[useVoskModel] notify() → status=' + _status + ' isListening=' + _isListening + ' subscribers=' + _subscribers.size);
  _subscribers.forEach((fn) => fn());
  if (_status === 'ready') {
    const cbs = _readyCallbacks.splice(0);
    cbs.forEach((cb) => cb());
  }
}

// ── Stable module-level functions ─────────────────────────────────────

// extrait le modèle du ZIP embarqué si absent du disque, puis initialise le moteur Vosk natif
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

    // NativeVosk attend un chemin filesystem brut, sans préfixe file://
    let cleanPath = MODEL_DIR.replace('file://', '');
    console.log('[voskLoad] checking subfolder model-fr-fr/');
    const subfolderInfo = await FileSystem.getInfoAsync(MODEL_DIR + 'model-fr-fr/');
    console.log('[voskLoad] subfolder exists=' + subfolderInfo.exists);
    if (subfolderInfo.exists) {
      cleanPath = MODEL_DIR.replace('file://', '') + 'model-fr-fr';
    }

    console.log('[voskLoad] calling NativeVosk.loadModel with path:', cleanPath);
    await NativeVosk.loadModel(cleanPath);
    console.log('[voskLoad] NativeVosk.loadModel() resolved — model ready');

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

// démarre l'écoute ; onPartial reçoit les résultats intermédiaires, onResult le résultat final
function voskStart(
  onPartial: (text: string) => void,
  onResult: (text: string) => void,
  onError?: (err: string) => void,
) {
  console.log('[voskStart] called — status=' + _status + ' isListening=' + _isListening);

  _voiceListeners.forEach((l) => l.remove());
  _voiceListeners.length = 0;
  console.log('[voskStart] previous listeners removed');

  try { NativeVosk.stop(); console.log('[voskStart] native NativeVosk.stop() called'); } catch (e) { console.warn('[voskStart] NativeVosk.stop() threw:', e); }
  if (_isListening) {
    _isListening = false;
    notify();
  }

  // courte pause pour que la session audio native se ferme complètement avant la réouverture
  console.log('[voskStart] scheduling NativeVosk.start() in 300ms');
  setTimeout(() => {
    console.log('[voskStart] setTimeout fired — registering listeners then calling NativeVosk.start()');

    // les listeners doivent être enregistrés AVANT start() : les événements peuvent arriver avant la résolution de la promesse
    _voiceListeners.push(
      NativeVosk.onResult((res: string) => {
        console.log('[voskStart] onResult (partial):', res);
        onPartial(res);
      }),
    );

    _voiceListeners.push(
      NativeVosk.onFinalResult((res: string) => {
        console.log('[voskStart] onFinalResult:', res);
        onResult(res);
        _isListening = false;
        notify();
      }),
    );

    _voiceListeners.push(
      NativeVosk.onError((err: string) => {
        console.error('[voskStart] onError:', err);
        onError?.(String(err));
        _isListening = false;
        notify();
      }),
    );

    console.log('[voskStart] listeners registered — calling NativeVosk.start()');
    // le TurboModule attend exactement 1 argument ; appeler start() sans {} lève une exception native
    Promise.resolve(NativeVosk.start({}))
      .then(() => {
        console.log('[voskStart] NativeVosk.start() resolved → _isListening=true');
        _isListening = true;
        notify();
      })
      .catch((e: any) => {
        console.error('[voskStart] NativeVosk.start() rejected:', e?.message ?? e);
        _voiceListeners.forEach((l) => l.remove());
        _voiceListeners.length = 0;
        onError?.(e?.message ?? 'Impossible de démarrer');
      });
  }, 300);
}

// stoppe la reconnaissance en cours et retire tous les listeners natifs
function voskStop() {
  console.log('[voskStop] called — status=' + _status + ' isListening=' + _isListening);
  if (_status === 'ready' || _isListening) {
    try { NativeVosk.stop(); console.log('[voskStop] native NativeVosk.stop() called'); } catch (e) { console.warn('[voskStop] NativeVosk.stop() threw:', e); }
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

// décharge le modèle de la mémoire (les fichiers disque sont conservés)
function voskUnload() {
  console.log('[voskUnload] called — status=' + _status);
  voskStop();
  _loadingRef = false;
  _status = 'idle';
  _modelPath = null;
  _error = null;
  notify();
}

// supprime les fichiers du modèle sur le disque et remet l'état à zéro (permet un re-téléchargement)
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
