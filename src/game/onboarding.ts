// The first few minutes (PRD §2) as a short list of nudges. What to suggest next depends only on
// what the player has already done, so nothing breaks if they do things in another order.
export type OnboardingStep = 'move' | 'greet' | 'book' | 'train' | 'guide';

export interface IntroPlan {
  /** District the game starts in. */
  district: string;
  greeter: string;
  nextDistrict: string;
  guide: string;
}

export class Onboarding {
  moved = false;
  openedBook = false;
  private finished = false;

  constructor(readonly plan: IntroPlan) {}

  /** The next thing to suggest, or null when the player knows their way around. */
  step(district: string, met: ReadonlySet<string>): OnboardingStep | null {
    if (this.finished) return null;
    const { plan } = this;
    if (district === plan.district) {
      if (met.has(plan.greeter)) return this.openedBook ? 'train' : 'book';
      return this.moved ? 'greet' : 'move';
    }
    // In the next district the guide says hello; any conversation means the player has the idea.
    if (district === plan.nextDistrict && [...met].every((id) => id === plan.greeter))
      return 'guide';
    this.finished = true;
    return null;
  }

  /** Time stands still at the airport, so a slow start never misses breakfast. */
  holdsTime(district: string): boolean {
    return !this.finished && district === this.plan.district;
  }

  finish(): void {
    this.finished = true;
  }

  get done(): boolean {
    return this.finished;
  }
}
