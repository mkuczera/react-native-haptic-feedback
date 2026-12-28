import HapticFeedback from "../hapticFeedback.web";
import { pattern } from "../utils/pattern";

describe("web haptic feedback", () => {
  const navigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const vibrate = jest.fn();

  beforeEach(() => {
    vibrate.mockClear();
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { vibrate },
    });
  });

  afterEach(() => {
    HapticFeedback.setEnabled(true);
    if (navigator) {
      Object.defineProperty(globalThis, "navigator", navigator);
    } else {
      Reflect.deleteProperty(globalThis, "navigator");
    }
  });

  it("starts with the first vibration and alternates pauses and pulses", () => {
    HapticFeedback.triggerPattern(pattern("oO.O"));
    expect(vibrate).toHaveBeenCalledWith([50, 50, 50, 200, 50]);
  });

  it("preserves a single continuous vibration at time zero", () => {
    HapticFeedback.triggerPattern([
      { time: 0, type: "continuous", duration: 300 },
    ]);
    expect(vibrate).toHaveBeenCalledWith([300]);
  });

  it("uses a zero-length vibration before an initial pause", () => {
    HapticFeedback.triggerPattern(pattern(".O"));
    expect(vibrate).toHaveBeenCalledWith([0, 150, 50]);
  });

  it("keeps adjacent pulses separated by a zero pause without reordering the input", () => {
    const events = [{ time: 50 }, { time: 0 }];
    HapticFeedback.triggerPattern(events);
    expect(vibrate).toHaveBeenCalledWith([50, 0, 50]);
    expect(events).toEqual([{ time: 50 }, { time: 0 }]);
  });

  it("does not vibrate for an empty pattern or when disabled", () => {
    HapticFeedback.triggerPattern([]);
    HapticFeedback.setEnabled(false);
    expect(HapticFeedback.isEnabled()).toBe(false);
    HapticFeedback.triggerPattern(pattern("oO"));
    HapticFeedback.trigger();
    HapticFeedback.impact();
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("shares vibration support and cancellation with built-in patterns", async () => {
    expect(HapticFeedback.isSupported()).toBe(true);
    HapticFeedback.trigger("notificationSuccess");
    HapticFeedback.impact("notificationSuccess", 0.5);
    HapticFeedback.impact("impactLight", 0.5);
    HapticFeedback.stop();
    expect(vibrate.mock.calls).toEqual([
      [[30, 40, 20]],
      [[15, 20, 10]],
      [10],
      [0],
    ]);
    expect(
      (await HapticFeedback.getSystemHapticStatus()).vibrationEnabled,
    ).toBe(true);
  });

  it("does not require a navigator when rendering on a server", async () => {
    Reflect.deleteProperty(globalThis, "navigator");
    expect(HapticFeedback.isSupported()).toBe(false);
    HapticFeedback.triggerPattern(pattern("oO"));
    HapticFeedback.stop();
    expect(vibrate).not.toHaveBeenCalled();
    expect(
      (await HapticFeedback.getSystemHapticStatus()).vibrationEnabled,
    ).toBe(false);
  });
});
