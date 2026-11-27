import { ActiveUserMode, WorkspaceTab } from '../types/jobmate';

export function pushTabHistory(
  history: WorkspaceTab[],
  nextTab: WorkspaceTab
): WorkspaceTab[] {
  if (history.length === 0) return [nextTab];
  if (history[history.length - 1] === nextTab) return history;
  return [...history, nextTab];
}

export function popTabHistory(history: WorkspaceTab[]): {
  nextTab: WorkspaceTab;
  nextHistory: WorkspaceTab[];
} {
  if (history.length <= 1) {
    return { nextTab: 'overview', nextHistory: ['overview'] };
  }
  const nextHistory = history.slice(0, -1);
  return {
    nextTab: nextHistory[nextHistory.length - 1],
    nextHistory,
  };
}

export function deriveUserModeForTab(
  tab: WorkspaceTab,
  currentMode: ActiveUserMode
): ActiveUserMode {
  if (tab === 'employer') return 'employer';
  if (tab !== 'overview') return 'seeker';
  return currentMode;
}

export interface EditableTargetLike {
  tagName?: string;
  isContentEditable?: boolean;
  closest?: (selector: string) => unknown;
}

export function shouldHandleBackspaceNavigation(
  target: EditableTargetLike | null,
  isModalOpen: boolean,
  hasModifierKey = false
): boolean {
  if (isModalOpen || hasModifierKey) return false;
  if (!target) return true;

  const tag = (target.tagName ?? '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return false;
  }
  if (target.isContentEditable) {
    return false;
  }
  if (typeof target.closest === 'function') {
    if (
      target.closest(
        'input, textarea, select, [contenteditable="true"], [role="textbox"]'
      )
    ) {
      return false;
    }
  }
  return true;
}
