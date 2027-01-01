// Everything lives in app.json; this only adds the Firebase config Android push notifications need.
// On EAS, upload it once as a file variable:
//   eas env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility sensitive --environment production --environment preview --environment development
// Locally, a google-services.json next to this file is picked up instead. Without either, the app still builds;
// Android simply can't register for push notifications.
/* global __dirname, Buffer */
const { existsSync } = require('node:fs');
const { join } = require('node:path');

// What is called EXPO_PUBLIC_... is built into the app, where anybody can read it. The public keys and the secret ones look
// alike, so a build that has a secret one in the wrong place stops here and never gets to the store.
function isSecret(value) {
  if (/^(sb_secret_|sbp_|sk[-_]|rk_|re_|gh[pousr]_|github_pat_|-----BEGIN)/.test(value)) return true;
  try {
    // Supabase's older keys say what they are: "anon" belongs in the app, "service_role" opens the whole database
    return JSON.parse(Buffer.from(value.split('.')[1], 'base64url').toString('utf8')).role === 'service_role';
  } catch {
    return false;
  }
}
function refuseSecrets() {
  const misplaced = Object.keys(process.env).filter(name => name.startsWith('EXPO_PUBLIC_') && isSecret((process.env[name] || '').trim()));
  if (misplaced.length) {
    throw new Error(`${misplaced.join(', ')} holds a secret key, and everybody who has the app could read it. Put the public key there, and replace the secret one where it was made.`);
  }
}

module.exports = ({ config }) => {
  refuseSecrets();
  const localFile = join(__dirname, 'google-services.json');
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON || (existsSync(localFile) ? './google-services.json' : undefined);
  return {
    ...config,
    android: { ...config.android, ...(googleServicesFile ? { googleServicesFile } : {}) },
  };
};
