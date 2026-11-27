import { test, expect } from './fixtures';
import { uniqueSuffix } from './helpers/date';

test('novo usuário cai em um dashboard vazio e não vê dados de outros usuários', async ({
  loginPage, dashboardPage, subjectsPage, sessionsPage, page,
}) => {
  const suffix = uniqueSuffix();
  await loginPage.register(
    'Estudante E2E',
    `e2e-${suffix}@exemplo.com`,
    'Senha123!',
  );
  await page.waitForURL('**/dashboard');
  await dashboardPage.expectLoaded();

  await expect(dashboardPage.hours).toHaveText('0,0h');
  await expect(dashboardPage.streak).toHaveText('0 dias');
  await expect(dashboardPage.goal).toHaveText('0%');

  await subjectsPage.open();
  await expect(subjectsPage.cards).toHaveCount(0);
  await expect(page.getByText('Nenhuma matéria ainda')).toBeVisible();

  await sessionsPage.open();
  await expect(sessionsPage.rows).toHaveCount(0);
  await expect(page.getByText('Nenhuma sessão encontrada')).toBeVisible();

  await page.getByTestId('logout').click();
  await expect(loginPage.submit).toBeVisible();
});
