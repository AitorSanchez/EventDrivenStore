import { render, screen, fireEvent } from '@testing-library/react';
import { NotificationBanner } from '../NotificationBanner';

describe('NotificationBanner', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should render message and auto-close after duration', () => {
    const onClose = jest.fn();
    render(
      <NotificationBanner
        message="Saved!"
        type="success"
        onClose={onClose}
        autoHideDuration={3000}
      />,
    );

    expect(screen.getByText('Saved!')).toBeInTheDocument();

    jest.advanceTimersByTime(3000);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should call onClose when close button is clicked', () => {
    const onClose = jest.fn();
    render(<NotificationBanner message="Error!" type="error" onClose={onClose} />);

    fireEvent.click(screen.getByLabelText('Close'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
