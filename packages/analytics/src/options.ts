import type { BeforeSendFn, PostHogConfig } from "posthog-js"
import { INGEST_PATH, type AnalyticsConfig, type AppEnv } from "./config"
import { currentDisplayMode, type DisplayMode } from "./display-mode"
import { replayLabel, replayPicture, replayRegions, replayText } from "./replay"
import { scrubCapture, scrubText } from "./scrub"

/**
 * `before_send` of the browser client, run on every event: the table code leaves it (`scrubCapture`), the deployment is
 * added as `env` and how the page is shown as `display_mode` (in the installed web app or a tab: `display-mode.ts`). They are added here rather than registered as super properties because `reset()` (a
 * withdrawn consent) clears the registered ones. A recording chunk (`$snapshot`) does not get them: it only carries the session it belongs to.
 */
export function beforeSend(env: AppEnv, displayMode: () => DisplayMode = currentDisplayMode): BeforeSendFn {
  return (capture) => {
    const scrubbed = scrubCapture(capture)
    if (!scrubbed || scrubbed.event === "$snapshot") return scrubbed
    return { ...scrubbed, properties: { ...scrubbed.properties, env, display_mode: displayMode() } }
  }
}

/**
 * The share of the sessions whose replay is kept, among the visitors who accepted: one in four, picked at random by the SDK when the session starts and kept to its end, so a game is recorded whole or not at all. Each replay is sent through our
 * own `/ingest` in many small requests. The events are not sampled: every session is still counted.
 */
export const REPLAY_SAMPLE_RATE = 0.25

/**
 * How light the picture of a board is in a replay: pictures a second, size against the one on the screen (a side) and WebP quality. The
 * frames are nearly all of what a replay weighs, and they go through our own `/ingest`, so through the site's data transfer (36 GB on
 * 2026-12-25 with PostHog's own 4, 1 and 0.4, which weigh about six times more). The cards stay readable; the interface around the board is not a picture and stays sharp.
 */
export const REPLAY_BOARD = { fps: 2, scale: 0.5, quality: 0.3 }

/**
 * The options of `posthog.init`. Before the visitor accepted, nothing is stored on the device (`persistence: "memory"`) and no
 * session is recorded; accepting switches both on later (`browser.ts`, `grant`), refusing never does.
 *
 * `defaults` is pinned to a dated set of PostHog's defaults rather than the newest: the newest ones switch on things this
 * site did not ask for (a "test user" flag on localhost that turns person profiles on). Everything that matters here is also
 * written out below, so a default that changes under us changes nothing.
 */
export function buildOptions(config: AnalyticsConfig, accepted: boolean): Partial<PostHogConfig> {
  return {
    // The proxy of `next.config.ts`: the browser only ever talks to this origin.
    api_host: INGEST_PATH,
    ui_host: config.uiHost,
    defaults: "2025-11-30",

    persistence: accepted ? "localStorage+cookie" : "memory",
    cross_subdomain_cookie: false,
    // A profile exists only for a player who accepted: the others stay anonymous events.
    person_profiles: "identified_only",

    capture_pageview: "history_change",
    autocapture: true,
    capture_exceptions: true,
    capture_performance: { network_timing: false, web_vitals: true },
    capture_heatmaps: false,
    capture_dead_clicks: false,

    // Feature flags, which hide a feature until the owner turns it on (`flags.ts`), are asked for with the page; no surveys, no experiments, so none of their scripts is fetched either.
    advanced_disable_feature_flags: false,
    disable_surveys: true,
    disable_conversations: true,
    disable_web_experiments: true,

    disable_session_recording: !accepted,
    // What the project's own settings say does not matter for these: a value set here wins over them.
    enable_recording_console_log: false,
    session_recording: {
      sampleRate: REPLAY_SAMPLE_RATE,
      maskAllInputs: true,
      recordHeaders: false,
      recordBody: false,
      captureCanvas: { recordCanvas: true, canvasFps: REPLAY_BOARD.fps, canvasQuality: String(REPLAY_BOARD.quality) },
      // The names and the pictures of the players on the table are painted black before a frame is encoded, and the frames of a canvas that does not say where it shows them are left out (`replay.ts`).
      canvasCapture: { resolutionScale: REPLAY_BOARD.scale, maskRegionsFn: replayRegions },
      // The recorder asks this function to mask the address of the page it records (the `href` of its first event): the
      // table code is removed at the source, the compressed chunks are not something `before_send` can read.
      maskCapturedNetworkRequestFn: (request) => ({ ...request, name: scrubText(request.name) }),
      // Same for the links and sources of the page it snapshots, where the names and the pictures of people are hidden too.
      maskAttributeFn: (name, value, element) => scrubText(replayPicture(name, replayLabel(name, value, element), window.location.origin)),
      // Every text of the page goes through `replayText`: stars for what is marked `ph-mask` and for the title of the tab, which spells the code of a table (« … · Table #4XV-XA1 »), and for the names of the players in any
      // sentence of a game (`hideNames`), which a game does not have to mark.
      maskTextSelector: "*",
      maskTextFn: replayText,
    },

    // The events leave together every five seconds, the longest the SDK allows, rather than three: each batch is a request of the site (`/ingest`). What waits when the page closes is sent then.
    request_queue_config: { flush_interval_ms: 5000 },

    before_send: beforeSend(config.appEnv),
  }
}
