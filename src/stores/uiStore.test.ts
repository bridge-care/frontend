import { describe, it, expect, beforeEach } from 'vitest';
import { useUiStore } from './uiStore';

describe('useUiStore', () => {
  beforeEach(() => {
    useUiStore.setState({ isSidebarOpen: false, activeModal: null });
  });

  it('toggles sidebar state', () => {
    expect(useUiStore.getState().isSidebarOpen).toBe(false);
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().isSidebarOpen).toBe(true);
    useUiStore.getState().toggleSidebar();
    expect(useUiStore.getState().isSidebarOpen).toBe(false);
  });

  it('opens and closes modal dialogs', () => {
    useUiStore.getState().openModal('NEW_ORDER_MODAL');
    expect(useUiStore.getState().activeModal).toBe('NEW_ORDER_MODAL');

    useUiStore.getState().closeModal();
    expect(useUiStore.getState().activeModal).toBeNull();
  });
});
