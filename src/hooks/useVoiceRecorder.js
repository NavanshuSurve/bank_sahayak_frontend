import { useCallback, useEffect, useRef, useState } from 'react';
import { CONFIG } from '../config.js';

export function useVoiceRecorder(maxSeconds = CONFIG.voice.maxPreviewSeconds) {
  const [recorderState, setRecorderState] = useState({ phase: 'idle', seconds: 0, message: '' });
  const [audioData, setAudioData] = useState(null); // { blob, mimeType, url, seconds }

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const generationRef = useRef(0);
  const phaseRef = useRef('idle');

  const clearAudio = useCallback(() => {
    setAudioData(prev => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, []);

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
  }, []);

  const cancel = useCallback(() => {
    generationRef.current += 1;
    clearInterval(intervalRef.current);
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
    stopTracks();
    phaseRef.current = 'idle';
    setRecorderState({ phase: 'idle', seconds: 0, message: '' });
  }, [stopTracks]);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop();
    }
  }, []);

  const start = useCallback(async () => {
    if (phaseRef.current !== 'idle') return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setRecorderState({
        phase: 'failed',
        seconds: 0,
        message: 'Microphone recording needs a supported browser on localhost or HTTPS.',
      });
      return;
    }

    clearAudio();
    const generation = ++generationRef.current;
    phaseRef.current = 'requesting';
    setRecorderState({ phase: 'requesting', seconds: 0, message: '' });

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (generation !== generationRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      streamRef.current = stream;
      const mimeType = CONFIG.voice.acceptedMimeTypes.find(type => MediaRecorder.isTypeSupported(type));
      const activeRecorder = new MediaRecorder(stream, mimeType ? { mimeType } : {});
      recorderRef.current = activeRecorder;

      const chunks = [];
      const started = Date.now();
      activeRecorder.ondataavailable = event => {
        if (event.data.size) chunks.push(event.data);
      };
      activeRecorder.onerror = () => {
        if (generation !== generationRef.current) return;
        cancel();
        setRecorderState({
          phase: 'failed',
          seconds: 0,
          message: 'Recording failed. Please try again or use text.',
        });
      };
      activeRecorder.onstop = () => {
        clearInterval(intervalRef.current);
        stream.getTracks().forEach(track => track.stop());
        if (generation !== generationRef.current) {
          chunks.length = 0;
          return;
        }
        streamRef.current = null;
        const resolvedMime = activeRecorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: resolvedMime });
        chunks.length = 0;
        phaseRef.current = 'idle';
        if (blob.size) {
          const seconds = Math.min(maxSeconds, Math.ceil((Date.now() - started) / 1000));
          const url = URL.createObjectURL(blob);
          setAudioData({ blob, mimeType: resolvedMime, url, seconds });
          setRecorderState({ phase: 'preview', seconds, message: '' });
        } else {
          setRecorderState({
            phase: 'failed',
            seconds: 0,
            message: 'No audio was captured. Please try again.',
          });
        }
      };

      activeRecorder.start();
      phaseRef.current = 'recording';
      setRecorderState({ phase: 'recording', seconds: 0, message: '' });
      intervalRef.current = setInterval(() => {
        const seconds = Math.floor((Date.now() - started) / 1000);
        if (seconds >= maxSeconds) stop();
        else setRecorderState({ phase: 'recording', seconds, message: '' });
      }, 250);
    } catch (error) {
      if (generation !== generationRef.current) return;
      stopTracks();
      phaseRef.current = 'idle';
      setRecorderState({
        phase: 'failed',
        seconds: 0,
        message:
          error.name === 'NotAllowedError'
            ? 'Microphone permission was denied. Allow microphone access or use text.'
            : 'The microphone could not be opened. Check your device permissions.',
      });
    }
  }, [cancel, clearAudio, maxSeconds, stop, stopTracks]);

  const discard = useCallback(() => {
    clearAudio();
    setRecorderState({ phase: 'idle', seconds: 0, message: '' });
  }, [clearAudio]);

  useEffect(() => () => {
    cancel();
    clearAudio();
  }, [cancel, clearAudio]);

  return { recorderState, audioData, start, stop, cancel, discard };
}
