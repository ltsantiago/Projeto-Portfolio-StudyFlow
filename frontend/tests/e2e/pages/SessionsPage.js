import { expect } from '@playwright/test';
import BasePage from './BasePage';

export default class SessionsPage extends BasePage {
  constructor(page) {
    super(page);
    this.newButton = page.getByTestId('new-session');
    this.rows = page.getByTestId('session-row');
    this.subjectInput = page.getByTestId('session-subject');
    this.dateInput = page.getByTestId('session-date');
    this.durationInput = page.getByTestId('session-duration');
    this.topicInput = page.getByTestId('session-topic');
    this.typeInput = page.getByTestId('session-type');
    this.startInput = page.getByTestId('session-start');
    this.saveButton = page.getByTestId('session-save');
    this.successAlert = page.getByTestId('success-alert');
    this.formError = page.getByRole('dialog').getByTestId('error-alert');
    this.confirmDelete = page.getByTestId('confirm-delete-session');
    this.filterSubject = page.getByTestId('filter-subject');
  }

  async open() {
    await this.goto('/sessions');
    await expect(this.newButton).toBeVisible();
    return this;
  }

  async openForm() {
    await this.newButton.click();
    await expect(this.saveButton).toBeVisible();
  }

  async fillForm({ subject, date, duration, topic, type = 'teoria', startTime = '', allowFuture = false }) {
    if (subject) await this.subjectInput.selectOption({ label: subject });
    if (date) {
      if (allowFuture) {
        await this.dateInput.evaluate((element) => element.removeAttribute('max'));
      }
      await this.dateInput.fill(date);
    }
    if (duration) await this.durationInput.fill(String(duration));
    if (topic) await this.topicInput.fill(topic);
    if (type) await this.typeInput.selectOption(type);
    if (startTime) await this.startInput.fill(startTime);
  }

  async save() {
    await this.saveButton.click();
  }

  async createSession(data) {
    await this.openForm();
    await this.fillForm(data);
    await this.save();
  }

  row(topic) {
    return this.rows.filter({ hasText: topic });
  }

  async remove(topic) {
    await this.row(topic).getByTestId('delete-session').click();
    await this.confirmDelete.click();
    await expect(this.row(topic)).toHaveCount(0);
  }
}
