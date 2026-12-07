import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { By, until, type WebDriver } from 'selenium-webdriver';
import { BASE_URL, createChromeDriver, ensureServer } from './driver';

describe('TaskBridge Selenium E2E Suite', () => {
  let driver: WebDriver;
  let serverHandle: { stop: () => Promise<void> } | null = null;

  beforeAll(async () => {
    serverHandle = await ensureServer();
    driver = await createChromeDriver();
  });

  afterAll(async () => {
    if (driver) {
      await driver.quit();
    }
    if (serverHandle) {
      await serverHandle.stop();
    }
  });

  it('renders the landing page with Post a Task and Find Work CTAs', async () => {
    await driver.get(BASE_URL);
    const heading = await driver.wait(until.elementLocated(By.css('h1')), 15000);
    await driver.wait(until.elementIsVisible(heading), 15000);

    expect(await heading.getText()).toContain('Get Things Done.');

    const postTaskLink = await driver.findElement(By.css('a[href="/signup?role=POSTER"]'));
    const findWorkLink = await driver.findElement(By.css('a[href="/signup?role=SEEKER"]'));

    expect(await postTaskLink.getText()).toContain('Post a Task');
    expect(await findWorkLink.getText()).toContain('Find Work');
  });

  it('renders the signup page with role radios and email input', async () => {
    await driver.get(`${BASE_URL}/signup`);
    const heading = await driver.wait(until.elementLocated(By.css('h1')), 15000);
    expect(await heading.getText()).toContain('Create Account');

    const emailInput = await driver.wait(until.elementLocated(By.css('#email')), 15000);
    await driver.wait(until.elementIsVisible(emailInput), 15000);

    const posterRadio = await driver.findElement(By.css('input[type="radio"][value="POSTER"]'));
    const seekerRadio = await driver.findElement(By.css('input[type="radio"][value="SEEKER"]'));

    expect(posterRadio).toBeDefined();
    expect(seekerRadio).toBeDefined();
  });

  it('shows validation error on login page for invalid Bangladeshi phone number', async () => {
    await driver.get(`${BASE_URL}/login`);

    const phoneInput = await driver.wait(until.elementLocated(By.css('#phone')), 15000);
    const passwordInput = await driver.findElement(By.css('#password'));
    const submitBtn = await driver.findElement(By.css('button[type="submit"]'));

    await phoneInput.sendKeys('12345');
    await passwordInput.sendKeys('Password123');
    await submitBtn.click();

    await driver.wait(async () => {
      const bodyText = await driver.findElement(By.css('body')).getText();
      return bodyText.includes('Invalid Bangladeshi phone number. Must match format 01XXXXXXXXX.');
    }, 10000);

    const bodyText = await driver.findElement(By.css('body')).getText();
    expect(bodyText).toContain('Invalid Bangladeshi phone number. Must match format 01XXXXXXXXX.');
  });

  it('renders the admin login page with email and password inputs', async () => {
    await driver.get(`${BASE_URL}/admin/login`);

    const heading = await driver.wait(until.elementLocated(By.css('h2')), 15000);
    expect(await heading.getText()).toContain('Admin Control Panel');

    const emailInput = await driver.findElement(By.css('#email'));
    const passwordInput = await driver.findElement(By.css('#password'));
    expect(await emailInput.isDisplayed()).toBe(true);
    expect(await passwordInput.isDisplayed()).toBe(true);
  });

  it('redirects unauthenticated requests from protected routes', async () => {
    await driver.get(`${BASE_URL}/poster/dashboard`);
    await driver.wait(async () => {
      const currentUrl = await driver.getCurrentUrl();
      return new URL(currentUrl).pathname === '/login';
    }, 15000);
    expect(new URL(await driver.getCurrentUrl()).pathname).toBe('/login');

    await driver.get(`${BASE_URL}/admin/dashboard`);
    await driver.wait(async () => {
      const currentUrl = await driver.getCurrentUrl();
      return new URL(currentUrl).pathname === '/admin/login';
    }, 15000);
    expect(new URL(await driver.getCurrentUrl()).pathname).toBe('/admin/login');
  });
});
