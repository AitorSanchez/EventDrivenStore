import { act, renderHook } from '@testing-library/react';
import { useNotification } from '../useNotification';

describe('useNotification', () => {
  it('starts hidden', () => {
    const { result } = renderHook(() => useNotification());

    expect(result.current.notification).toEqual({
      message: '',
      type: 'success',
      visible: false,
    });
  });

  it('shows a notification with message and type', () => {
    const { result } = renderHook(() => useNotification());

    act(() => {
      result.current.showNotification('Saved!', 'success');
    });
    expect(result.current.notification).toEqual({
      message: 'Saved!',
      type: 'success',
      visible: true,
    });

    act(() => {
      result.current.showNotification('Oops', 'error');
    });
    expect(result.current.notification).toEqual({ message: 'Oops', type: 'error', visible: true });
  });

  it('hides the notification but keeps its content on close', () => {
    const { result } = renderHook(() => useNotification());

    act(() => {
      result.current.showNotification('Saved!', 'success');
    });
    act(() => {
      result.current.closeNotification();
    });

    expect(result.current.notification.visible).toBe(false);
    expect(result.current.notification.message).toBe('Saved!');
  });

  it('returns stable callbacks across renders', () => {
    const { result, rerender } = renderHook(() => useNotification());
    const { showNotification, closeNotification } = result.current;

    rerender();

    expect(result.current.showNotification).toBe(showNotification);
    expect(result.current.closeNotification).toBe(closeNotification);
  });
});
