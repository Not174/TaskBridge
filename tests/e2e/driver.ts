import { execSync, spawn } from 'node:child_process';
import { Browser, Builder, type WebDriver } from 'selenium-webdriver';
import chrome from 'selenium-webdriver/chrome';

export const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:3000';

export async function createChromeDriver(): Promise<WebDriver> {
  const options = new chrome.Options();
  options.addArguments('--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,900');

  if (process.env.SELENIUM_HEADLESS !== 'false') {
    options.addArguments('--headless=new');
  }

  return new Builder().forBrowser(Browser.CHROME).setChromeOptions(options).build();
}

async function isServerReachable(url: string): Promise<boolean> {
  try {
    await fetch(url);
    return true;
  } catch {
    return false;
  }
}

export async function ensureServer(): Promise<{ stop: () => Promise<void> }> {
  if (await isServerReachable(BASE_URL)) {
    return { stop: async () => {} };
  }

  const child = spawn('npm run dev', {
    cwd: process.cwd(),
    shell: true,
    stdio: 'ignore',
  });

  const deadline = Date.now() + 90000;
  while (Date.now() < deadline) {
    if (await isServerReachable(BASE_URL)) {
      return {
        stop: async () => {
          if (!child.pid) return;
          if (process.platform === 'win32') {
            try {
              execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
            } catch {
              // Process already exited
            }
          } else {
            child.kill('SIGTERM');
          }
        },
      };
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  if (child.pid && process.platform === 'win32') {
    try {
      execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    } catch {
      // Process already exited
    }
  } else {
    child.kill('SIGTERM');
  }

  throw new Error(`Timed out waiting for Next.js server at ${BASE_URL}`);
}
