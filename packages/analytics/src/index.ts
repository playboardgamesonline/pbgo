/**
 * The isomorphic part of `@pbgo/analytics`: settings, event types, the consent rules, the URL scrubber, the banner texts and the
 * room the banner keeps free. No PostHog here and nothing that runs on import: the SDKs live behind `./server` and `./client`.
 */
export {
  ANALYTICS_ENABLED,
  CONFIG,
  INGEST_PATH,
  isExcludedPath,
  resolveConfig,
  type AnalyticsConfig,
  type AppEnv,
  type RawEnv,
} from "./config"
export {
  ACCEPT_ALL,
  addMonths,
  answerFrom,
  answerOf,
  CONSENT_KEY,
  CONSENT_RENEWAL_MONTHS,
  CONSENT_REVISION,
  clearConsent,
  makeConsent,
  parseConsent,
  readConsent,
  REJECT_OPTIONAL,
  writeConsent,
  type Answer,
  type Choice,
  type Consent,
  type ConsentStore,
} from "./consent"
export { isGameSlug } from "./cta"
export { errorCodeOf, type ErrorCode } from "./error-code"
export { groupIdOf, type GroupId } from "./group-id"
export type {
  AccountChange,
  AccountService,
  AuthProvider,
  ClientEvents,
  FriendRequestSource,
  GameOrder,
  GameRoute,
  InstallPlatform,
  InstallWayKey,
  Language,
  Locale,
  SearchedList,
  ServerEvents,
  SettingKey,
  SignInMethod,
  TableListSource,
  TableSettingKey,
  TableVisibility,
} from "./events"
export { cookieValue, isLocale, LOCALE_COOKIE, pickLocale } from "./locale"
export { RESERVED_HEIGHT_VAR, reserveSpace } from "./reserve"
export { CODE_PLACEHOLDER, HANDLE_PLACEHOLDER, scrubCapture, scrubDeep, scrubText, type Capture } from "./scrub"
export { SESSION_HEADER, sessionIdOf } from "./session"
export { cleanComment, PLATFORM_SURVEY, SESSION_RATING, SURVEY_COMMENT_MAX, SURVEYS, surveyCapture, type PlatformSurveyContext, type SessionRatingContext, type SurveyContext, type SurveyEvents, type SurveyMark, type SurveyName } from "./survey"
export { BANNER_TEXTS, type BannerTexts } from "./texts"
