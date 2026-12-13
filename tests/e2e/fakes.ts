// Test doubles: a fake Android bridge, a fake Supabase, a fake GitHub
// release, and a fake microphone that plays a guitar-like tone.
import type { Page } from "@playwright/test";

export const SUPABASE = "https://tuampzpsciqannjolflv.supabase.co";
export const USER = { id: "11111111-1111-4111-8111-111111111111", email: "aaditya@example.com", user_metadata: {} };

export function session() {
  const now = Math.floor(Date.now() / 1000);
  return {
    access_token: "fake-access",
    refresh_token: "fake-refresh",
    token_type: "bearer",
    expires_in: 86400,
    expires_at: now + 86400,
    user: { ...USER, aud: "authenticated", role: "authenticated", app_metadata: {}, created_at: "2026-01-01T00:00:00Z" },
  };
}

/** What the fake account database holds, so tests can look inside. */
export type FakeDb = Record<string, Record<string, unknown>[]>;

export async function fakeSupabase(page: Page, opts: { tablesMissing?: boolean } = {}): Promise<FakeDb> {
  const db: FakeDb = { fretline_lessons: [], fretline_tab_fixes: [], fretline_settings: [] };
  const keys: Record<string, string[]> = { fretline_lessons: ["video_id"], fretline_tab_fixes: ["video_id"], fretline_settings: [] };
  await page.route(`${SUPABASE}/**`, async (route) => {
    const url = new URL(route.request().url());
    const table = url.pathname.replace("/rest/v1/", "");
    if (table in db) {
      if (opts.tablesMissing)
        return route.fulfill({ status: 404, json: { code: "PGRST205", message: `Could not find the table 'public.${table}' in the schema cache` } });
      const req = route.request();
      if (req.method() === "POST") {
        const body = req.postDataJSON();
        for (const row of Array.isArray(body) ? body : [body]) {
          const full = { user_id: USER.id, ...row };
          const i = db[table].findIndex((r) => keys[table].every((k) => r[k] === full[k]));
          if (i >= 0) db[table][i] = { ...db[table][i], ...full };
          else db[table].push(full);
        }
        return route.fulfill({ status: 201, body: "" });
      }
      const rows = db[table];
      if ((req.headers()["accept"] ?? "").includes("vnd.pgrst.object")) {
        if (!rows.length) return route.fulfill({ status: 406, json: { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: "The result contains 0 rows" } });
        return route.fulfill({ json: rows[0] });
      }
      return route.fulfill({ json: rows });
    }
    if (url.pathname === "/auth/v1/token") {
      const body = route.request().postDataJSON() as { email?: string; password?: string };
      if (body.password === "right-password") return route.fulfill({ json: session() });
      return route.fulfill({ status: 400, json: { error: "invalid_grant", error_description: "Invalid login credentials", msg: "Invalid login credentials" } });
    }
    if (url.pathname === "/auth/v1/logout") return route.fulfill({ status: 204, body: "" });
    if (url.pathname === "/auth/v1/user") return route.fulfill({ json: session().user });
    if (url.pathname === "/rest/v1/profiles") return route.fulfill({ json: { display_name: "Aaditya" } });
    return route.fulfill({ status: 404, json: {} });
  });
  return db;
}

export async function signedIn(page: Page): Promise<void> {
  await page.addInitScript((s) => localStorage.setItem("fretline:auth", JSON.stringify(s)), session());
}

/** Pretend to be the Android app (Capacitor sees an Android bridge). */
export async function fakeNative(page: Page): Promise<void> {
  await page.addInitScript(() => {
    (window as unknown as { androidBridge: unknown }).androidBridge = { postMessage() {} };
  });
}

export async function fakeRelease(page: Page, tag: string): Promise<void> {
  await page.route("https://api.github.com/**", (route) =>
    route.fulfill({
      json: { tag_name: tag, assets: [{ name: `fretline-${tag}-main.apk`, browser_download_url: "https://example.com/fretline.apk" }] },
    }),
  );
}

/**
 * Replaces the microphone with a plucked-string-like tone whose pitch the
 * test sets with window.__mic.set(freq) (0 = silence). `deny` simulates the
 * user refusing the mic permission.
 */
export async function fakeMic(page: Page, opts: { deny?: boolean; buds?: boolean } = {}): Promise<void> {
  await page.addInitScript(({ deny, buds }) => {
    let ctx: AudioContext | null = null;
    let oscs: OscillatorNode[] = [];
    let gain: GainNode | null = null;
    let noise: AudioBufferSourceNode | null = null;
    const w = window as unknown as { __mic: { set(freq: number): void; calls: number; asked: string[] } };
    // With buds, the phone lists their mic first and gives it by default.
    const devices = buds
      ? [
          { kind: "audioinput", deviceId: "default", label: "Default", groupId: "" },
          { kind: "audioinput", deviceId: "bt", label: "Bluetooth headset", groupId: "" },
          { kind: "audioinput", deviceId: "phone", label: "Speakerphone", groupId: "" },
        ]
      : [{ kind: "audioinput", deviceId: "phone", label: "Speakerphone", groupId: "" }];
    w.__mic = {
      calls: 0,
      asked: [],
      set(freq: number) {
        if (!ctx || !gain) return;
        // Like a new pluck: a short silence, then the note.
        const t = ctx.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(0, t);
        oscs.forEach((o, i) => o.frequency.setValueAtTime(freq * (i + 1) || 1, t + 0.1));
        if (freq) gain.gain.setValueAtTime(0.3, t + 0.15);
      },
    };
    Object.defineProperty(navigator, "mediaDevices", { value: {}, configurable: true });
    (navigator.mediaDevices as MediaDevices).enumerateDevices = async () => devices as MediaDeviceInfo[];
    (navigator.mediaDevices as MediaDevices).getUserMedia = async (c?: MediaStreamConstraints) => {
      w.__mic.calls++;
      if (deny) throw new DOMException("Permission denied", "NotAllowedError");
      const want = ((c?.audio as MediaTrackConstraints)?.deviceId as { exact?: string })?.exact;
      w.__mic.asked.push(want ?? "");
      const id = want ?? (buds ? "bt" : "phone");
      const dev = devices.find((d) => d.deviceId === id)!;
      const silent = id === "bt"; // the buds' mic can't hear the guitar
      const stream = await makeStream(silent);
      const track = stream.getAudioTracks()[0];
      Object.defineProperty(track, "label", { value: dev.label });
      track.getSettings = () => ({ deviceId: id });
      return stream;
    };
    const makeStream = async (silent: boolean) => {
      ctx = new AudioContext();
      const dest = ctx.createMediaStreamDestination();
      gain = ctx.createGain();
      gain.gain.value = 0;
      oscs = [1, 0.5, 0.3, 0.2].map((amp) => {
        const o = ctx!.createOscillator();
        const g = ctx!.createGain();
        g.gain.value = amp;
        o.connect(g).connect(gain!);
        o.start();
        return o;
      });
      // A little room noise.
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.004;
      noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      noise.connect(dest);
      noise.start();
      if (!silent) gain.connect(dest);
      return dest.stream;
    };
  }, { deny: opts.deny ?? false, buds: opts.buds ?? false });
}

export async function shot(page: Page, name: string, project: string): Promise<void> {
  await page.screenshot({ path: `test-results/shots/${project}-${name}.png` });
}

/**
 * YouTube's IFrame player stand-in: a grey box with a clock. `blocked`
 * makes it fail like a video that can't be embedded.
 */
export async function fakeYouTube(page: Page, opts: { blocked?: string[] } = {}): Promise<void> {
  const blocked = JSON.stringify(opts.blocked ?? []);
  await page.route("https://www.youtube.com/iframe_api", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `(() => {
        const BLOCKED = ${blocked};
        class Player {
          constructor(el, o) {
            this.o = o; this.t = (o.playerVars && o.playerVars.start) || 0; this.rate = 1; this.state = 5; this.dur = 300;
            const box = document.createElement("div");
            box.className = "fake-yt"; box.style.cssText = "position:absolute;inset:0;background:#333;color:#ddd;display:grid;place-items:center;font:14px monospace";
            box.textContent = "video " + o.videoId;
            el.replaceWith(box); this.box = box; window.__yt = this;
            setTimeout(() => {
              o.events.onReady && o.events.onReady();
              if (BLOCKED.includes(o.videoId)) o.events.onError && o.events.onError({ data: 150 });
            }, 30);
            // (by the clock, so a busy machine can't slow the video down)
            let last = Date.now();
            this.timer = setInterval(() => {
              const now = Date.now();
              const slow = this.stutterUntil && now < this.stutterUntil ? 0.35 : 1;
              if (this.state === 1 && !(this.stallUntil && now < this.stallUntil)) { this.t += ((now - last) / 1000) * this.rate * slow; if (this.t >= this.dur) { this.t = this.dur; this.set(0); } }
              last = now;
              this.box.textContent = "video " + o.videoId + " @ " + this.t.toFixed(1);
            }, 20);
          }
          set(s) { this.state = s; this.o.events.onStateChange && this.o.events.onStateChange({ data: s }); }
          // window.__ytLag = { seek, pause, clock, stall, stutter } (ms) makes it slow like the real
          // player: a jump or a pause lands late, its clock is only told now and then,
          // and after a jump it says "playing" while its clock stands still (buffering).
          lag(k) { return (window.__ytLag && window.__ytLag[k]) || 0; }
          playVideo() { clearTimeout(this.pausing); this.set(1); }
          pauseVideo() {
            const ms = this.lag("pause");
            if (!ms) return this.set(2);
            clearTimeout(this.pausing);
            this.pausing = setTimeout(() => { this.set(2); (this.stops = this.stops || []).push(this.t); }, ms);
          }
          seekTo(s) {
            const to = Math.max(0, Math.min(this.dur, s));
            const ms = this.lag("seek");
            const stall = this.lag("stall");
            if (stall) this.stallUntil = Date.now() + ms + stall;
            // stutter: then it plays slowly for a while, still saying "playing"
            const stutter = this.lag("stutter");
            if (stutter) this.stutterUntil = Date.now() + ms + stall + 600 + stutter;
            if (!ms) { this.t = to; return; }
            setTimeout(() => { this.t = to; }, ms);
          }
          getCurrentTime() {
            const ms = this.lag("clock");
            if (!ms) return this.t;
            const now = Date.now();
            if (this.toldAt === undefined || now - this.toldAt >= ms) { this.toldAt = now; this.told = this.t; }
            return this.told;
          }
          getDuration() { return this.dur; }
          getPlayerState() { return this.state; }
          setPlaybackRate(r) { this.rate = r; }
          mute() { this.muted = true; }
          unMute() { this.muted = false; }
          destroy() { clearInterval(this.timer); }
        }
        window.YT = { Player };
        setTimeout(() => window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady(), 10);
      })();`,
    }),
  );
  await page.route("https://i.ytimg.com/**", (route) => route.fulfill({ status: 404, body: "" }));
}

/** The phone app's lesson reader, with a lesson that has chapters and captions. */
export async function fakeLessonInfo(page: Page, captionsJson3: string): Promise<void> {
  await page.addInitScript((json3) => {
    const lessons: Record<string, unknown> = {
      ZeeuvgrDUeQ: {
        videoId: "ZeeuvgrDUeQ",
        title: "Neon intro, fingerstyle lesson",
        uploader: "Let's Play Guitar",
        durationSec: 300,
        thumbnail: null,
        chapters: [
          { title: "Intro", startSec: 0 },
          { title: "Riff part 1", startSec: 60 },
          { title: "Full play-through", startSec: 240 },
        ],
        captions: [
          { lang: "en", name: "English (auto-generated)", auto: true, url: "https://www.youtube.com/api/timedtext?v=ZeeuvgrDUeQ&lang=en&kind=asr" },
          { lang: "hi", name: "Hindi", auto: false, url: "https://www.youtube.com/api/timedtext?v=ZeeuvgrDUeQ&lang=hi" },
        ],
      },
      "2Lq784V-KPw": {
        videoId: "2Lq784V-KPw",
        title: "No captions here",
        uploader: "Fingerstyle Club",
        durationSec: 120,
        thumbnail: null,
        chapters: [],
        captions: [],
      },
    };
    const hindi = JSON.stringify({ events: [{ tStartMs: 1000, dDurationMs: 3000, segs: [{ utf8: "नमस्ते दोस्तों" }] }] });
    (window as unknown as { __fretlineFakeLessonInfo: unknown }).__fretlineFakeLessonInfo = {
      info: async ({ videoId }: { videoId: string }) => {
        await new Promise((r) => setTimeout(r, 150));
        const l = lessons[videoId];
        if (!l) throw new Error("Video unavailable");
        return l;
      },
      fetchText: async ({ url }: { url: string }) => ({ text: url.includes("lang=hi") ? hindi : json3 }),
    };
  }, captionsJson3);
}

/**
 * The phone's tab scanner, playing back a real frame (Love Story) for the
 * overview, a made-up pass through the video (one tab page shown from 2 s
 * to 12 s with the cursor moving across), the real tab area, and a stand-in reader.
 */
export async function fakeTabScan(page: Page, overviewB64: string, _ocr: unknown, opts: { noTab?: boolean; staleBefore?: number } = {}): Promise<void> {
  await page.addInitScript(
    ({ gray, noTab, staleBefore }) => {
      const listeners: Record<string, ((x: unknown) => void)[]> = {};
      const emit = (ev: string, x: unknown) => (listeners[ev] ?? []).forEach((f) => f(x));
      const b64 = (arr: Uint8Array) => btoa(String.fromCharCode(...arr));
      const w = window as unknown as { __fretlineFakeTabScan: unknown; __scanCalls: string[] };
      w.__scanCalls = [];
      w.__fretlineFakeTabScan = {
        addListener: async (ev: string, fn: (x: unknown) => void) => {
          (listeners[ev] ??= []).push(fn);
          return { remove: async () => (listeners[ev] = listeners[ev].filter((f) => f !== fn)) };
        },
        prepare: async () => ({ width: 1080, height: 607, bytes: 42e6, downloaded: false }),
        download: async ({ videoId, maxHeight }: { videoId: string; maxHeight?: number }) => {
          w.__scanCalls.push("download");
          w.__scanHeight = maxHeight;
          for (let i = 1; i <= 4; i++) {
            await new Promise((r) => setTimeout(r, 80));
            emit("progress", { videoId, phase: "download", done: i * 10.5e6, total: 42e6 });
          }
        },
        overview: async () => {
          w.__scanCalls.push("overview");
          const g = noTab ? btoa("Z".repeat(640 * 360)) : gray; // flat grey, no tab
          return { width: 640, height: 360, durationSec: 14, frames: [0, 1, 2].map((k) => ({ t: 3 + k * 3, w: 640, h: 360, gray: g })) };
        },
        features: async ({ videoId, rect }: { videoId: string; rect: { x: number; y: number; w: number; h: number } }) => {
          w.__scanCalls.push("features");
          // the tab area's 64×12 thumbnail, as the phone measures it
          const all = Uint8Array.from(atob(gray), (c) => c.charCodeAt(0));
          const thumb = new Uint8Array(64 * 12);
          const sum = new Float64Array(64 * 12);
          const cnt = new Uint32Array(64 * 12);
          for (let y = 0; y < rect.h; y += 2)
            for (let x = 0; x < rect.w; x++) {
              const k = Math.min(11, Math.floor((y * 12) / rect.h)) * 64 + Math.min(63, Math.floor((x * 64) / rect.w));
              sum[k] += all[(rect.y + y) * 640 + rect.x + x];
              cnt[k]++;
            }
          for (let k = 0; k < thumb.length; k++) thumb[k] = cnt[k] ? sum[k] / cnt[k] : 0;
          const frames = [];
          for (let t = 0; t < 14; t += 0.25) {
            const tab = t >= 2 && t < 12;
            const m = tab ? thumb : new Uint8Array(64 * 12).fill(60);
            const u = new Uint8Array(480).fill(128);
            if (tab) {
              const x = Math.round(((t - 2) / 10) * 479);
              for (let i = -1; i <= 1; i++) u[Math.max(0, Math.min(479, x + i))] = 175;
            }
            frames.push({ t, y: b64(new Uint8Array(480).fill(tab ? 228 : 60)), u: b64(u), m: b64(m) });
          }
          for (let i = 0; i < frames.length; i += 20) emit("features", { videoId, frames: frames.slice(i, i + 20) });
        },
        // The tab area of the real frame at each time.
        areas: async ({ times, rect }: { times: number[]; rect: { x: number; y: number; w: number; h: number } }) => {
          w.__scanCalls.push("areas");
          const all = Uint8Array.from(atob(gray), (c) => c.charCodeAt(0));
          const area = new Uint8Array(rect.w * rect.h);
          for (let y = 0; y < rect.h; y++) area.set(all.subarray((rect.y + y) * 640 + rect.x, (rect.y + y) * 640 + rect.x + rect.w), y * rect.w);
          let s = "";
          for (const v of area) s += String.fromCharCode(v);
          // (staleBefore: like a phone handing back an older frame — a blank one here)
          const stale = (t: number) => {
            let b = "";
            for (let i = 0; i < rect.w * rect.h; i++) b += String.fromCharCode(i % 97 === 0 ? 40 : 235);
            return t < staleBefore ? btoa(b) : btoa(s);
          };
          return { results: times.map((t) => ({ t, x: rect.x, y: rect.y, w: rect.w, h: rect.h, gray: stale(t), image: "/data/fake/tab.jpg" })) };
        },
        // Stands in for ML Kit: every mark in the neat row reads as a digit.
        read: async ({ gray: g, w: lw, h: lh }: { gray: string; w: number; h: number }) => {
          const px = Uint8Array.from(atob(g), (c) => c.charCodeAt(0));
          const chars: unknown[] = [];
          const ink = (x: number, y0: number, y1: number) => {
            for (let y = y0; y < y1; y++) if (px[y * lw + x] < 128) return true;
            return false;
          };
          // rows of ink, then runs of inked columns within each row
          let y = 0;
          while (y < lh) {
            let rowInk = false;
            for (let x = 0; x < lw && !rowInk; x++) rowInk = px[y * lw + x] < 128;
            if (!rowInk) {
              y++;
              continue;
            }
            const y0 = y;
            while (y < lh) {
              let any = false;
              for (let x = 0; x < lw && !any; x++) any = px[y * lw + x] < 128;
              if (!any) break;
              y++;
            }
            let x = 0;
            while (x < lw) {
              if (!ink(x, y0, y)) {
                x++;
                continue;
              }
              const x0 = x;
              while (x < lw && ink(x, y0, y)) x++;
              chars.push({ c: String((x0 + y0) % 9 + 1), x: x0, y: y0, w: x - x0, h: y - y0 });
            }
          }
          return { chars };
        },
        cancel: async () => {},
        deleteVideo: async () => {
          w.__scanCalls.push("deleteVideo");
        },
        // The sound: 14 s of quiet with a click every half second.
        audio: async ({ videoId, rate }: { videoId: string; rate: number }) => {
          w.__scanCalls.push("audio");
          const n = 14 * rate;
          for (let start = 0; start < n; start += rate * 5) {
            const len = Math.min(rate * 5, n - start);
            const b = new Uint8Array(len * 2);
            for (let i = 0; i < len; i++) {
              const v = (start + i) % (rate / 2) < 40 ? 12000 : 0;
              b[2 * i] = v & 0xff;
              b[2 * i + 1] = (v >> 8) & 0xff;
            }
            let str = "";
            for (const x of b) str += String.fromCharCode(x);
            emit("audio", { videoId, start, pcm: btoa(str) });
          }
          return { rate, samples: n };
        },
        saveReport: async ({ json }: { json: string }) => {
          (w as any).__scanReport = JSON.parse(json);
        },
        shareReport: async () => {
          (w as any).__shared = true;
        },
      };
    },
    { gray: overviewB64, noTab: opts.noTab ?? false, staleBefore: opts.staleBefore ?? 0 },
  );
}
