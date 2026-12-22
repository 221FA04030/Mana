import { useEffect, useRef, useState } from 'react';

const PROBLEMS = {
  'not-allowed': 'Allow the microphone for this site to search by voice.',
  'service-not-allowed': "Voice search isn't available here. Type instead.",
  'audio-capture': 'No microphone was found.',
  'no-speech': "We didn't hear anything. Try again.",
};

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
      if (error !== 'aborted') setProblem(PROBLEMS[error] ?? "Voice search didn't work. Type instead.");
    };
    listener.onend = () => setListening(false);
    session.current = listener;
    setProblem(null);
    setListening(true);
    listener.start();
  }

  return { isSupported: Boolean(Recognition), isListening, problem, toggle };
}
