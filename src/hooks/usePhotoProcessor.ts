import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { classify } from '../processing/core';
import { pickImage, processImage, saveImage, sweepCache, type Photo } from '../processing/imagePipeline';
import type en from '../i18n/en.json';

type State =
  | { status: 'idle' }
  | { status: 'selected'; photo: Photo }
  | { status: 'processing' | 'cancelling'; photo: Photo; percent: number }
  | { status: 'ready' | 'saving' | 'saved'; photo: Photo; result: string };

export function usePhotoProcessor(t: typeof en) {
  const [state, setState] = useState<State>({ status: 'idle' });
  const [picking, setPicking] = useState(false);
  const locked = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    sweepCache();
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);

  const photo = 'photo' in state ? state.photo : null;
  const resultUri = 'result' in state ? state.result : null;
  const isProcessing = state.status === 'processing' || state.status === 'cancelling';
  const isSaving = state.status === 'saving';

  function notify(error: unknown, title: string) {
    const kind = classify(error);
    if (kind === 'cancelled' || !mounted.current) return;
    console.warn('RePixel operation failed', state.status, kind);
    Alert.alert(title, kind === 'permission' ? t.allow : t[kind]);
  }

  async function pickPhoto() {
    if (locked.current) return;
    locked.current = true;
    setPicking(true);
    let keep = [photo?.uri, resultUri].filter((uri): uri is string => !!uri);
    try {
      const next = await pickImage();
      if (next && mounted.current) {
        keep = [next.uri];
        setState({ status: 'selected', photo: next });
      }
    } catch (error) {
      notify(error, t.openError);
    } finally {
      sweepCache(keep);
      locked.current = false;
      if (mounted.current) setPicking(false);
    }
  }

  async function startProcessing() {
    if (state.status !== 'selected' || locked.current) return;
    locked.current = true;
    const job = new AbortController();
    controller.current = job;
    const source = state.photo;
    const report = (percent: number) => {
      if (!job.signal.aborted) setState({ status: 'processing', photo: source, percent });
    };
    report(0);
    try {
      const result = await processImage(source, job.signal, report);
      if (mounted.current) setState({ status: 'ready', photo: source, result });
      sweepCache(mounted.current ? [result] : []);
    } catch (error) {
      sweepCache(mounted.current ? [source.uri] : []);
      if (mounted.current) setState(state);
      if (!job.signal.aborted) notify(error, t.processError);
    } finally {
      controller.current = null;
      locked.current = false;
    }
  }

  function cancel() {
    if (state.status !== 'processing') return;
    controller.current?.abort();
    setState({ ...state, status: 'cancelling' });
  }

  async function saveToGallery() {
    if (state.status !== 'ready' || locked.current) return;
    locked.current = true;
    setState({ ...state, status: 'saving' });
    try {
      await saveImage(state.result);
      if (mounted.current) setState({ ...state, status: 'saved' });
    } catch (error) {
      if (mounted.current) setState(state);
      notify(error, t.saveError);
    } finally {
      locked.current = false;
    }
  }

  return { photo, resultUri, pickPhoto, startProcessing, saveToGallery, cancel, isProcessing, isSaving,
    isSaved: state.status === 'saved', busy: picking || isProcessing || isSaving, cancelling: state.status === 'cancelling',
    percent: 'percent' in state ? state.percent : 0 };
}
