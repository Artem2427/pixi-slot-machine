type NavigatorLike = Partial<Pick<Navigator, 'vibrate'>>;

/** Vibration API (Android Chrome; no-op elsewhere). Can be disabled from settings. */
export class VibrationService {
  public enabled = true;

  public constructor(
    private readonly nav: NavigatorLike = typeof navigator === 'undefined' ? {} : navigator,
  ) {}

  public get isSupported(): boolean {
    return typeof this.nav.vibrate === 'function';
  }

  public vibrate(pattern: number | number[]): boolean {
    if (!this.enabled || !this.isSupported) return false;
    try {
      return this.nav.vibrate?.(pattern) ?? false;
    } catch {
      return false;
    }
  }
}
