import { expect } from '@playwright/test';
import BasePage from './BasePage';

export default class ReviewsPage extends BasePage {
  constructor(page) {
    super(page);
    this.pendingTab = page.getByTestId('review-tab-pending');
    this.completedTab = page.getByTestId('review-tab-completed');
    this.rows = page.getByTestId('review-row');
    this.completeButtons = page.getByTestId('review-complete');
    this.subjectFilter = page.getByTestId('review-subject-filter');
  }

  async open() {
    await this.goto('/reviews');
    await expect(this.pendingTab).toBeVisible();
    return this;
  }

  row(topic) {
    return this.rows.filter({ hasText: topic });
  }

  async complete(topic) {
    await this.row(topic).getByTestId('review-complete').click();
    await expect(this.row(topic)).toHaveCount(0);
  }

  async showCompleted() {
    await this.completedTab.click();
  }
}
