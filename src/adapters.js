import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

const KEY = 'speakup_settings';
export const SET = Object.assign({ apiKey: '', chatModel: 'claude-haiku-5-5', evalModel: 'claude-sonnet-5-5', handsFree: true, slow: false },
  (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })());
export const saveSet = () => { try { localStorage.setItem(KEY, JSON.stringify(SET)); } catch (e) {} };

function parseJSON(t) {
  t = String(t || '').replace(/```json|```/g, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  return JSON.parse(a >= 0 ? t.slice(a, b + 1) : t);
}
export const sample = {
  async json(input, opts = {}) {
    if (!SET.apiKey) throw { code: 'no_key' };
    const messages = typeof input === 'string' ? [{ role: 'user', content: input }] : input;
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': SET.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: opts.modelTier === 'complex' ? SET.evalModel : SET.chatModel, max_tokens: opts.modelTier === 'complex' ? 2000 : 1200, messages })
    });
    const j = await res.json();
    if (!res.ok) throw { code: 'api', message: (j.error && j.error.message) || ('HTTP ' + res.status) };
    return parseJSON((j.content || []).filter(c => c.type === 'text').map(c => c.text).join(''));
  }
};

let ttsStop = false, ttsCb = null;
const one = (text, o = {}) => TextToSpeech.speak({ text, lang: 'en-US', rate: (o.rate || 1) * (SET.slow ? 0.85 : 1), pitch: o.voice === 'glassy' ? 0.8 : 1.05, volume: 1, category: 'playback' });
export const tts = {
  async speak(t, o = {}) {
    ttsStop = false; ttsCb && ttsCb({ state: 'speaking' });
    try {
      if (Array.isArray(t)) { for (const l of t) { if (ttsStop) break; await one(l.text, Object.assign({}, o, l)); } }
      else await one(t, o);
    } finally { ttsCb && ttsCb({ state: 'idle' }); }
  },
  stop() { ttsStop = true; return TextToSpeech.stop().catch(() => {}); },
  onState(cb) { ttsCb = cb; }
};

let cbP = () => {}, cbF = () => {}, cbS = () => {}, last = '', active = false, wd = null, pend = [], manual = false;
function finish(reason) {
  if (!active) return; active = false; clearTimeout(wd);
  const t = last; last = '';
  if (t) cbF({ text: t });
  cbS({ state: 'idle', reason: manual ? 'stopped' : reason }); manual = false;
  pend.forEach(f => f()); pend = [];
}
function arm(ms) { clearTimeout(wd); wd = setTimeout(() => { SpeechRecognition.stop().catch(() => {}); setTimeout(() => finish('ended'), 600); }, ms); }
SpeechRecognition.addListener('partialResults', d => { const t = (d.matches && d.matches[0]) || ''; if (t && active) { last = t; cbP({ text: t }); arm(20000); } });
SpeechRecognition.addListener('listeningState', d => { if (d.status === 'stopped' && active) setTimeout(() => finish('ended'), 900); });
export const dict = {
  onPartial(f) { cbP = f; }, onFinal(f) { cbF = f; }, onState(f) { cbS = f; },
  async start() {
    const p = await SpeechRecognition.checkPermissions();
    if (p.speechRecognition !== 'granted') { const r = await SpeechRecognition.requestPermissions(); if (r.speechRecognition !== 'granted') throw { code: 'not_granted' }; }
    last = ''; active = true; cbS({ state: 'listening' }); arm(9000);
    SpeechRecognition.start({ language: 'en-US', partialResults: true, popup: false, maxResults: 1 }).catch(() => finish('ended'));
  },
  stop() {
    if (!active) return Promise.resolve();
    manual = true;
    return new Promise(res => { pend.push(res); SpeechRecognition.stop().catch(() => {}); setTimeout(() => finish('stopped'), 900); });
  }
};
