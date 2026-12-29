/* global __APP_COMMIT_SHA__ */
export const APP_VERSION = Object.freeze({
  major: 0,
  minor: 1,
  patch: 3,
  build: '20261021.1',
});

export const APP_VERSION_NUMBER = `${APP_VERSION.major}.${APP_VERSION.minor}.${APP_VERSION.patch}`;

const commitSha = typeof __APP_COMMIT_SHA__ === 'string' ? __APP_COMMIT_SHA__.trim() : '';
export const APP_COMMIT_SHA_SHORT = commitSha ? commitSha.slice(0, 7) : '';

export function getAppVersionLabel() {
  const label = `Versão ${APP_VERSION_NUMBER} · Build ${APP_VERSION.build}`;
  return APP_COMMIT_SHA_SHORT ? `${label} · ${APP_COMMIT_SHA_SHORT}` : label;
}