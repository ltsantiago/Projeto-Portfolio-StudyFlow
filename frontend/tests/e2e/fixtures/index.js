import { test as base } from '@playwright/test';
import LoginPage from '../pages/LoginPage';
import DashboardPage from '../pages/DashboardPage';
import SubjectsPage from '../pages/SubjectsPage';
import SessionsPage from '../pages/SessionsPage';
import ReviewsPage from '../pages/ReviewsPage';
import { USERS } from './users';

/** Page Objects + sessão autenticada reutilizável (fixture do Playwright). */
export const test = base.extend({
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  dashboardPage: async ({ page }, use) => use(new DashboardPage(page)),
  subjectsPage: async ({ page }, use) => use(new SubjectsPage(page)),
  sessionsPage: async ({ page }, use) => use(new SessionsPage(page)),
  reviewsPage: async ({ page }, use) => use(new ReviewsPage(page)),

  authenticatedPage: async ({ page, loginPage }, use) => {
    await loginPage.login(USERS.carla.email, USERS.carla.password);
    await page.waitForURL('**/dashboard');
    await use(page);
  },
});

export { expect } from '@playwright/test';
export { USERS };
