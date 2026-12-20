// Sending a postcard out of the app: the card is turned into a picture and handed to the phone's own share sheet
// (Messages, WhatsApp, Mail, Save Image ...), with a line of words and the link to get the app.
//
// The two parts that make and send the picture are loaded only when they are used. A build of the app made before
// they were added does not have them; there the words and the link go out without the picture, and nothing fails.

import type { ComponentRef, RefObject } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { Platform, Share, type View } from 'react-native';

export type Sent = 'picture' | 'words' | 'nothing';

export async function sharePicture(view: RefObject<ComponentRef<typeof View> | null>, message: string): Promise<Sent> {
  try {
    const { captureRef } = await import('react-native-view-shot');
    const made = await captureRef(view as Parameters<typeof captureRef>[0], { format: 'png', quality: 1, result: 'tmpfile' });
    const uri = made.startsWith('file://') ? made : `file://${made}`;
    if (Platform.OS === 'ios') {
      // The iPhone's share sheet takes the picture and the words together.
      await Share.share({ url: uri, message });
      return 'picture';
    }
    // A build without the sharing part sends the words instead. Checked first, because loading a package whose
    // native half is missing is reported as a fatal error even from inside try/catch.
    const Sharing = requireOptionalNativeModule('ExpoSharing') ? await import('expo-sharing') : null;
    if (Sharing && (await Sharing.isAvailableAsync())) {
      // Android's takes one thing at a time, so the picture goes, with the app's address printed under the card.
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Send your postcard' });
      return 'picture';
    }
  } catch {
    // no picture: fall through to the words
  }
  try {
    await Share.share({ message });
    return 'words';
  } catch {
    return 'nothing';
  }
}
