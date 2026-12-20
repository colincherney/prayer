// Where to send someone to get the app, and where to send someone to review it.
// The App Store number is the live listing's ("Saint Central: Pray Together"), read from Apple's own lookup on
// 19 Dec 2026. There is no Play Store link in the project yet, so Android points at the website.

import { Platform } from 'react-native';

export const APP_STORE_ID = '6742437524';
export const APP_STORE_URL = `https://apps.apple.com/app/id${APP_STORE_ID}`;
/** Opens the App Store straight on the page for writing a review. */
export const REVIEW_URL = `${APP_STORE_URL}?action=write-review`;
export const SITE_URL = 'https://saintcentral.app';
/** The short address printed on things people share: easy to read and to type. */
export const SITE_NAME = 'saintcentral.app';

/** The link that goes out with something shared from this phone. */
export const downloadUrl = (): string => (Platform.OS === 'ios' ? APP_STORE_URL : SITE_URL);
