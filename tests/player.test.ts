import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import * as player from '../miniprogram/utils/player';
import type { PlayableEpisode } from '../miniprogram/types/models';

const EPISODE: PlayableEpisode = {
  slug: 'founder-ep-014',
  title: '测试节目',
  duration_sec: 600,
  play: { type: 'self_hosted', url: 'https://media.example.invalid/x.m4a' },
};

test('play 从指定章节开始并进入播放态', () => {
  player.reset();
  const state = player.play(EPISODE, 420);
  assert.equal(state.slug, 'founder-ep-014');
  assert.equal(state.playing, true);
  assert.equal(state.currentTime, 420);
  assert.equal(state.duration, 600);
  player.reset();
});

test('seek 不改变播放状态且夹在 0–duration', () => {
  player.reset();
  player.play(EPISODE, 0);
  const paused = player.pause();
  assert.equal(paused.playing, false);
  assert.equal(player.seek(999).currentTime, 600);
  assert.equal(player.seek(-3).currentTime, 0);
  assert.equal(player.snapshot().playing, false);
  player.reset();
});

test('toggle：播放中再点变暂停，暂停时再点继续', () => {
  player.reset();
  player.toggle(EPISODE, 0);
  assert.equal(player.snapshot().playing, true);
  player.toggle(EPISODE, 30);
  assert.equal(player.snapshot().playing, false);
  player.toggle(EPISODE, 30);
  assert.equal(player.snapshot().playing, true);
  player.reset();
});

test('subscribe 立即推送一次快照并可退订', () => {
  player.reset();
  player.play(EPISODE, 0);
  player.pause();
  const seen: number[] = [];
  const off = player.subscribe((state) => seen.push(state.currentTime));
  player.seek(12);
  off();
  player.seek(24);
  assert.deepEqual(seen, [0, 12]);
  player.reset();
});

test('play 新的一集会重置进度', () => {
  player.reset();
  player.play(EPISODE, 300);
  const next = player.play({ ...EPISODE, slug: 'other', duration_sec: 100 }, 0);
  assert.equal(next.slug, 'other');
  assert.equal(next.currentTime, 0);
  player.reset();
});
