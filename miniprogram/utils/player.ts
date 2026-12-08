/**
 * 全局播放器服务（单例）。
 *
 * 本单接口为 mock，没有真实音频文件，因此用 250ms 定时器推进播放进度，
 * 对外暴露的接口与真实 InnerAudioContext 一致（play/pause/seek/subscribe）。
 * 接入真实音频时只需把 _tick 换成 audio.onTimeUpdate，页面无需改动。
 */
import type { PlayType, PlayableEpisode } from '../types/models';

const TICK_MS = 250;

export interface PlayerState {
  slug: string;
  title: string;
  playing: boolean;
  currentTime: number;
  duration: number;
  playType: PlayType;
  sourceUrl: string;
}

export type PlayerListener = (state: PlayerState) => void;

const state: PlayerState = {
  slug: '',
  title: '',
  playing: false,
  currentTime: 0,
  duration: 0,
  playType: 'self_hosted',
  sourceUrl: '',
};

const listeners = new Set<PlayerListener>();
let timer: ReturnType<typeof setInterval> | null = null;

export function snapshot(): PlayerState {
  return { ...state };
}

function emit(): void {
  const view = snapshot();
  listeners.forEach((fn) => {
    try {
      fn(view);
    } catch (err) {
      // 订阅方异常不应打断播放，交给订阅方自己上报。
      console.error('[player] listener error', err);
    }
  });
}

function stopTimer(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

function startTimer(): void {
  stopTimer();
  timer = setInterval(() => {
    if (!state.playing) return;
    state.currentTime = Math.min(state.duration, state.currentTime + TICK_MS / 1000);
    if (state.currentTime >= state.duration) {
      state.playing = false;
      stopTimer();
    }
    emit();
  }, TICK_MS);
}

/** 载入并播放一集；同一集重复调用等价于继续播放。 */
export function play(episode: PlayableEpisode, startAt?: number): PlayerState {
  const sameEpisode = state.slug === episode.slug;
  if (!sameEpisode) {
    state.slug = episode.slug;
    state.title = episode.title || '';
    state.duration = Number(episode.duration_sec) || 0;
    state.playType = (episode.play && episode.play.type) || 'self_hosted';
    state.sourceUrl = (episode.play && episode.play.url) || '';
    state.currentTime = Number(startAt) || 0;
  } else if (typeof startAt === 'number') {
    state.currentTime = Math.max(0, Math.min(state.duration, startAt));
  }
  state.playing = true;
  startTimer();
  emit();
  return snapshot();
}

export function pause(): PlayerState {
  state.playing = false;
  stopTimer();
  emit();
  return snapshot();
}

export function toggle(episode: PlayableEpisode, startAt?: number): PlayerState {
  if (state.slug === episode.slug && state.playing) return pause();
  return play(episode, typeof startAt === 'number' ? startAt : state.currentTime);
}

/** 跳转到指定秒；不改变播放/暂停状态。 */
export function seek(seconds: number): PlayerState {
  const target = Math.max(0, Math.min(state.duration || 0, Number(seconds) || 0));
  state.currentTime = target;
  emit();
  return snapshot();
}

export function subscribe(fn: PlayerListener): () => void {
  listeners.add(fn);
  fn(snapshot());
  return () => {
    listeners.delete(fn);
  };
}

/** 仅供测试与页面卸载时清理。 */
export function reset(): void {
  stopTimer();
  state.slug = '';
  state.title = '';
  state.playing = false;
  state.currentTime = 0;
  state.duration = 0;
  state.playType = 'self_hosted';
  state.sourceUrl = '';
  emit();
}
