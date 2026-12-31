import { useEffect, useState } from 'react';
import { Keyboard, Platform, ScrollView } from 'react-native';
import type { RefObject } from 'react';

// For KeyboardAvoidingView's `enabled`. On Android it leaves a gap at the bottom after
// the keyboard closes, about as tall as the status and navigation bars, because the
// "keyboard closed" event leaves those bars out of the screen height. Switching it off
// while the keyboard is closed removes the gap. Always true on iOS and web.
export function useKeyboardAvoidingEnabled(): boolean {
  const [open, setOpen] = useState(() => Keyboard.isVisible());
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setOpen(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return Platform.OS !== 'android' || open;
}

// Scrolls to the end once the keyboard is fully open, so a field near the bottom of
// the screen ends up above it. Scrolling straight away on focus ran before the screen
// had made room for the keyboard, and the field stayed covered (KAR-1056).
export function scrollToEndAfterKeyboard(ref: RefObject<ScrollView | null>) {
  const go = () => setTimeout(() => ref.current?.scrollToEnd({ animated: true }), 80);
  if (Keyboard.isVisible()) { go(); return; }
  const sub = Keyboard.addListener('keyboardDidShow', () => { sub.remove(); go(); });
  setTimeout(() => sub.remove(), 2000);
}
