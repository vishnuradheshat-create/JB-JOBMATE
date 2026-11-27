import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveUserModeForTab,
  popTabHistory,
  pushTabHistory,
  shouldHandleBackspaceNavigation,
} from './navigation';

test('pushTabHistory avoids consecutive duplicates and appends new routes', () => {
  const h1 = pushTabHistory(['overview'], 'partners');
  assert.deepEqual(h1, ['overview', 'partners']);

  const h2 = pushTabHistory(h1, 'partners');
  assert.deepEqual(h2, ['overview', 'partners']);

  const h3 = pushTabHistory(h2, 'joint-resume');
  assert.deepEqual(h3, ['overview', 'partners', 'joint-resume']);
});

test('popTabHistory steps back cleanly and defaults to overview at root', () => {
  const step1 = popTabHistory(['overview', 'partners', 'joint-resume']);
  assert.equal(step1.nextTab, 'partners');
  assert.deepEqual(step1.nextHistory, ['overview', 'partners']);

  const step2 = popTabHistory(step1.nextHistory);
  assert.equal(step2.nextTab, 'overview');
  assert.deepEqual(step2.nextHistory, ['overview']);

  const root = popTabHistory(['overview']);
  assert.equal(root.nextTab, 'overview');
  assert.deepEqual(root.nextHistory, ['overview']);
});

test('deriveUserModeForTab switches mode for employer and seeker workspaces', () => {
  assert.equal(deriveUserModeForTab('employer', 'seeker'), 'employer');
  assert.equal(deriveUserModeForTab('partners', 'employer'), 'seeker');
  assert.equal(deriveUserModeForTab('overview', 'employer'), 'employer');
});

test('shouldHandleBackspaceNavigation ignores inputs, textareas, modals, and modifiers', () => {
  assert.equal(shouldHandleBackspaceNavigation({ tagName: 'BODY' }, false, false), true);
  assert.equal(shouldHandleBackspaceNavigation({ tagName: 'BUTTON' }, false, false), true);
  assert.equal(shouldHandleBackspaceNavigation({ tagName: 'INPUT' }, false, false), false);
  assert.equal(shouldHandleBackspaceNavigation({ tagName: 'TEXTAREA' }, false, false), false);
  assert.equal(shouldHandleBackspaceNavigation({ tagName: 'SELECT' }, false, false), false);
  assert.equal(
    shouldHandleBackspaceNavigation({ tagName: 'DIV', isContentEditable: true }, false, false),
    false
  );
  assert.equal(shouldHandleBackspaceNavigation({ tagName: 'BODY' }, true, false), false);
  assert.equal(shouldHandleBackspaceNavigation({ tagName: 'BODY' }, false, true), false);
});
