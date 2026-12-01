// Everything lives in app.json; this only adds the Firebase config Android push notifications need.
// On EAS, upload it once as a file variable:
//   eas env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility sensitive --environment production --environment preview --environment development
// Locally, a google-services.json next to this file is picked up instead. Without either, the app still builds;
// Android simply can't register for push notifications.
/* global __dirname */
const { existsSync } = require('node:fs');
const { join } = require('node:path');

module.exports = ({ config }) => {
  const localFile = join(__dirname, 'google-services.json');
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON || (existsSync(localFile) ? './google-services.json' : undefined);
  return {
    ...config,
    android: { ...config.android, ...(googleServicesFile ? { googleServicesFile } : {}) },
  };
};
