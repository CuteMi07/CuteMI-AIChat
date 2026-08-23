const { withInfoPlist } = require('@expo/config-plugins');

/**
 * Allow cleartext HTTP (ATS) for dev backend on IP / localhost.
 * Required for http://47.103.79.144:8003 — Expo Go ignores app.json ATS; use expo run:ios.
 */
function withAllowHttp(config) {
  return withInfoPlist(config, (cfg) => {
    cfg.modResults.NSAppTransportSecurity = {
      NSAllowsArbitraryLoads: true,
      NSAllowsLocalNetworking: true,
      NSAllowsArbitraryLoadsInWebContent: true,
      NSExceptionDomains: {
        '47.103.79.144': {
          NSExceptionAllowsInsecureHTTPLoads: true,
          NSIncludesSubdomains: true,
          NSTemporaryExceptionAllowsInsecureHTTPLoads: true,
        },
        localhost: {
          NSExceptionAllowsInsecureHTTPLoads: true,
        },
      },
    };
    return cfg;
  });
}

module.exports = withAllowHttp;
