import { expect } from '@playwright/test';
import BasePage from './BasePage';

export default class DashboardPage extends BasePage {
  constructor(page) {
    super(page);
    this.hours = page.getByTestId('dashboard-hours');
    this.streak = page.getByTestId('dashboard-streak');
    this.goal = page.getByTestId('dashboard-goal');
    this.xp = page.getByTestId('dashboard-xp');
    this.periodFilter = page.getByTestId('period-filter');
    this.subjectFilter = page.getByTestId('subject-filter');
    this.chart = page.getByTestId('study-chart');
    this.reviewsLink = page.getByTestId('go-reviews');
  }

  async expectLoaded() {
    await expect(this.hours).toBeVisible();
    await expect(this.chart).toBeVisible();
  }

  async selectPeriod(value) {
    await this.periodFilter.selectOption(value);
  }

  async selectSubject(labelOrValue) {
    await this.subjectFilter.selectOption({ label: labelOrValue });
  }

  async streakNumber() {
    return Number((await this.streak.innerText()).match(/\d+/)[0]);
  }

  async xpNumber() {
    return Number((await this.xp.innerText()).match(/\d+/)[0]);
  }
}
