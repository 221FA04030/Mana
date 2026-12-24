import { useEffect, useRef, useState } from 'react';
import { t, words } from '../i18n/t.js';

const PROBLEMS = words({
  'not-allowed': 'common.allowTheMicrophoneForThis',
  'service-not-allowed': 'common.voiceSearchIsntAvailableHere',
  'audio-capture': 'common.noMicrophoneWasFound',
  'no-speech': 'common.weDidntHearAnythingTry',
});

/**
 * One spoken search, heard by the browser's own speech service: `onHeard` gets the words. Browsers without
 * one, such as Firefox, say `isSupported: false`, and the button is left out.
 */
export function useVoice(onHeard) {
  const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
  const session = useRef(null);
  const [isListening, setListening] = useState(false);
  const [problem, setProblem] = useState(null);

  useEffect(() => () => session.current?.abort(), []);

  function toggle() {
    if (isListening) {
      session.current.stop();
      return;
    }
    const listener = new Recognition();
    listener.lang = 'en-IN';
    listener.onresult = ({ results }) => onHeard(results[0][0].transcript.replace(/[.?!]+$/, ''));
    listener.onerror = ({ error }) => {
      if (error !== 'aborted') setProblem(PROBLEMS[error] ?? t('common.voiceSearchDidntWorkType'));
    };
    listener.onend = () => setListening(false);
    session.current = listener;
    setProblem(null);
    setListening(true);
    listener.start();
  }

  return { isSupported: Boolean(Recognition), isListening, problem, toggle };
}
