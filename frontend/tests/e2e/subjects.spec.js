import { test, expect } from './fixtures';
import { uniqueSuffix } from './helpers/date';

test('cria, edita e exclui matéria pelo frontend', async ({ authenticatedPage, subjectsPage }) => {
  await subjectsPage.open();
  const original = `Biologia E2E ${uniqueSuffix()}`;
  const renamed = `Bio Avançada ${uniqueSuffix()}`;

  await subjectsPage.create({ name: original, goalHours: '6', color: '#0ea5e9' });
  await expect(subjectsPage.card(original)).toContainText('6,0h');

  await subjectsPage.rename(original, renamed);
  await expect(subjectsPage.card(renamed)).toBeVisible();

  await subjectsPage.remove(renamed);
  await expect(subjectsPage.card(renamed)).toHaveCount(0);
  await expect(authenticatedPage.getByTestId('nav-dashboard')).toBeVisible();
});
