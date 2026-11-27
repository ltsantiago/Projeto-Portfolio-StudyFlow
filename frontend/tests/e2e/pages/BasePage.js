export default class BasePage {
  constructor(page) {
    this.page = page;
  }

  async goto(path) {
    await this.page.goto(path);
    return this;
  }

  async waitForText(text) {
    await this.page.getByText(text, { exact: false }).first().waitFor({ state: 'visible' });
  }
}
