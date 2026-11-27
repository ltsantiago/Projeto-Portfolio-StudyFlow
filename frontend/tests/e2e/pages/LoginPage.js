import BasePage from './BasePage';

export default class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.email = page.getByTestId('login-email');
    this.password = page.getByTestId('login-password');
    this.submit = page.getByTestId('login-submit');
    this.registerTab = page.getByRole('tab', { name: 'Criar conta' });
    this.name = page.getByTestId('register-name');
    this.registerEmail = page.getByTestId('register-email');
    this.registerPassword = page.getByTestId('register-password');
    this.registerSubmit = page.getByTestId('register-submit');
    this.errorAlert = page.getByTestId('error-alert');
  }

  async open() {
    return this.goto('/login');
  }

  async login(email, password) {
    await this.open();
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
    await this.page.waitForURL('**/dashboard');
  }

  async register(name, email, password) {
    await this.open();
    await this.registerTab.click();
    await this.name.fill(name);
    await this.registerEmail.fill(email);
    await this.registerPassword.fill(password);
    await this.registerSubmit.click();
    await this.page.waitForURL('**/dashboard');
  }
}
