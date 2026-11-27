import { test, expect } from './fixtures';
import { addDays, formatBR, todayISO, uniqueSuffix } from './helpers/date';

test('registrar sessão de teoria concede XP com bônus e agenda revisão em 7 dias', async ({
  authenticatedPage, sessionsPage, dashboardPage, reviewsPage,
}) => {
  const topic = `Grafos e Árvores E2E ${uniqueSuffix()}`;
  const initialXp = await (async () => {
    await dashboardPage.expectLoaded();
    return dashboardPage.xpNumber();
  })();

  await sessionsPage.open();
  await sessionsPage.createSession({
    subject: 'Estruturas de Dados',
    date: todayISO(),
    duration: 30,
    topic,
    type: 'teoria',
    startTime: '',
  });

  await expect(sessionsPage.successAlert).toContainText('+450 XP');
  await expect(sessionsPage.successAlert).toContainText('bônus de ofensiva');
  await expect(sessionsPage.successAlert).toContainText('revisão agendada');
  await expect(sessionsPage.row(topic)).toBeVisible();
  await expect(sessionsPage.row(topic)).toContainText('30 min');

  await dashboardPage.goto('/dashboard');
  await dashboardPage.expectLoaded();
  expect(await dashboardPage.xpNumber()).toBe(initialXp + 450);

  await reviewsPage.open();
  await expect(reviewsPage.row(topic)).toContainText(formatBR(addDays(todayISO(), 7)));
  await reviewsPage.complete(topic);
  await reviewsPage.showCompleted();
  await expect(reviewsPage.row(topic)).toBeVisible();
});
