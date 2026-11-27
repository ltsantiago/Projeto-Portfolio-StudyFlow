import { test, expect } from './fixtures';

test('dashboard do usuário avançado mostra ofensiva, XP, metas e filtros', async ({
  authenticatedPage, dashboardPage,
}) => {
  await dashboardPage.expectLoaded();

  expect(await dashboardPage.streakNumber()).toBeGreaterThanOrEqual(5);
  expect(await dashboardPage.xpNumber()).toBeGreaterThanOrEqual(5550);
  await expect(dashboardPage.goal).toContainText('%');
  await expect(dashboardPage.hours).toContainText('h');

  await dashboardPage.selectPeriod('month');
  await expect(dashboardPage.periodFilter).toHaveValue('month');
  await expect(dashboardPage.chart).toBeVisible();

  await dashboardPage.selectSubject('Estruturas de Dados');
  await expect(dashboardPage.subjectFilter).toHaveValue(/.+/);
  await expect(dashboardPage.goal).toBeVisible();
  await expect(authenticatedPage.getByText('Metas por matéria')).toBeVisible();
});
