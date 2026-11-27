import { expect } from '@playwright/test';
import BasePage from './BasePage';

export default class SubjectsPage extends BasePage {
  constructor(page) {
    super(page);
    this.newButton = page.getByTestId('new-subject');
    this.cards = page.getByTestId('subject-card');
    this.nameInput = page.getByTestId('subject-name');
    this.colorInput = page.getByTestId('subject-color');
    this.goalInput = page.getByTestId('subject-goal');
    this.saveButton = page.getByTestId('subject-save');
    this.formError = page.getByRole('dialog').getByTestId('error-alert');
    this.confirmDelete = page.getByTestId('confirm-delete-subject');
  }

  async open() {
    await this.goto('/subjects');
    await expect(this.newButton).toBeVisible();
    return this;
  }

  card(name) {
    return this.cards.filter({ hasText: name });
  }

  async create({ name, goalHours = '5', color = '#2563eb' }) {
    await this.newButton.click();
    await this.nameInput.fill(name);
    await this.goalInput.fill(goalHours);
    if (color) await this.colorInput.fill(color);
    await this.saveButton.click();
    await expect(this.card(name)).toBeVisible();
  }

  async rename(oldName, newName) {
    await this.card(oldName).getByTestId('edit-subject').click();
    await this.nameInput.fill(newName);
    await this.saveButton.click();
    await expect(this.card(newName)).toBeVisible();
  }

  async remove(name) {
    await this.card(name).getByTestId('delete-subject').click();
    await this.confirmDelete.click();
    await expect(this.card(name)).toHaveCount(0);
  }
}
