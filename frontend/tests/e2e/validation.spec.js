import { test, expect, USERS } from './fixtures';
import { addDays, todayISO, uniqueSuffix } from './helpers/date';

test('frontend exibe erros de regras de negócio ao registrar sessões inválidas', async ({
  loginPage, sessionsPage, page,
}) => {
  await loginPage.login(USERS.ana.email, USERS.ana.password);
  await sessionsPage.open();

  const pastDate = addDays(todayISO(), -40);
  const suffix = uniqueSuffix();

  await sessionsPage.createSession({
    subject: 'Matemática', date: pastDate, duration: 700,
    topic: `Maratona ${suffix}`, type: 'revisao',
  });
  await expect(sessionsPage.successAlert).toBeVisible();

  await sessionsPage.createSession({
    subject: 'Matemática', date: pastDate, duration: 30,
    topic: `Excedente ${suffix}`, type: 'revisao',
  });
  await expect(sessionsPage.formError).toContainText('Limite diário');
  await page.keyboard.press('Escape');

  await sessionsPage.createSession({
    subject: 'Matemática', date: addDays(todayISO(), 3), duration: 30,
    topic: `Futuro ${suffix}`, type: 'revisao', allowFuture: true,
  });
  await expect(sessionsPage.formError).toContainText('data futura');
});
