import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

const KEY = 'speakup_settings';
export const SET = Object.assign({ provider: 'gemini', apiKey: '', chatModel: '', evalModel: '', handsFree: true, slow: false },
  (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } })());
if (!SET.provider || SET.provider === 'free') SET.provider = 'gemini';
export const saveSet = () => { try { localStorage.setItem(KEY, JSON.stringify(SET)); } catch (e) {} };
export const DEF = {
  free: ['openai', 'openai'],
  gemini: ['gemini-flash-latest', 'gemini-flash-latest'],
  claude: ['claude-haiku-5-5', 'claude-sonnet-5-5']
};

function parseJSON(t) {
  t = String(t || '').replace(/```json|```/g, '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  return JSON.parse(a >= 0 ? t.slice(a, b + 1) : t);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function openaiStyle(urls, key, model, messages, json) {
  let lastErr = null;
  for (const url of urls) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const h = { 'content-type': 'application/json' };
        if (key) h.authorization = 'Bearer ' + key;
        const body = { model, messages };
        if (json) body.response_format = { type: 'json_object' };
        const res = await fetch(url, { method: 'POST', headers: h, body: JSON.stringify(body) });
        if (res.status === 429 || res.status >= 500) { lastErr = { code: 'busy', message: 'HTTP ' + res.status }; await sleep(attempt ? 16000 : 6000); continue; }
        const j = await res.json().catch(() => null);
        if (!res.ok || !j) { lastErr = { code: 'api', message: (j && j.error && (j.error.message || j.error)) || ('HTTP ' + res.status) }; break; }
        const c = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        if (c) return c;
        lastErr = { code: 'api', message: 'empty' }; break;
      } catch (e) { lastErr = { code: 'net', message: String(e && e.message || e) }; break; }
    }
  }
  throw lastErr || { code: 'net' };
}
export const sample = {
  async json(input, opts = {}) {
    const p = SET.provider === 'claude' ? 'claude' : 'gemini';
    if (!SET.apiKey) throw { code: 'no_key' };
    const messages = typeof input === 'string' ? [{ role: 'user', content: input }] : input;
    const ev = opts.modelTier === 'complex';
    const model = (ev ? SET.evalModel : SET.chatModel) || DEF[p][ev ? 1 : 0];
    let text;
    if (p === 'claude') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': SET.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify({ model, max_tokens: ev ? 2000 : 1200, messages })
      });
      const j = await res.json();
      if (!res.ok) throw { code: 'api', message: (j.error && j.error.message) || ('HTTP ' + res.status) };
      text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    } else if (p === 'gemini') {
      text = await openaiStyle(['https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'], SET.apiKey, model, messages, true);
    } else {
      text = await openaiStyle(['https://text.pollinations.ai/openai', 'https://gen.pollinations.ai/v1/chat/completions'], SET.apiKey || '', model, messages, false);
    }
    return parseJSON(text);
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
