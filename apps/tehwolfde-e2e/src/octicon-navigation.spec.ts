import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

// Longer than LEAVING_TIMEOUT_MS in libs/git-portfolio/src/lib/octicon.directive.ts,
// so the directive's timer has run out before the navigation commits.
const SLOW_NAVIGATION_DELAY_MS = 2000;

const CONSOLE_ERRORS_KEY = 'octicon-navigation-console-errors';

/**
 * Opens the portfolio with one mocked repository and waits until an icon is
 * requested. Icon requests never get an answer, so they are pending when the
 * page navigates away.
 *
 * In Chromium the console error fixture does not see what the page that is
 * being left logs (Playwright reports no console event from it), so every
 * page of the tab also writes its `console.error` calls to session storage,
 * which the next page of the same origin can still read (see
 * `consoleErrorsOfTab`).
 */
const openPortfolioWithPendingIcons = async (page: Page) => {
  await page.addInitScript((key) => {
    const original = console.error.bind(console);
    console.error = (...args: unknown[]) => {
      const errors = JSON.parse(sessionStorage.getItem(key) ?? '[]');
      errors.push(args.map((arg) => String(arg)).join(' '));
      sessionStorage.setItem(key, JSON.stringify(errors));
      original(...args);
    };
  }, CONSOLE_ERRORS_KEY);

  await page.route('**/api.github.com/users/tehw0lf/repos**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          name: 'mock-repo-1',
          description: 'A mock repository for testing',
          html_url: 'https://github.com/tehw0lf/mock-repo-1',
          language: 'TypeScript',
          stargazers_count: 15,
          forks_count: 3,
          fork: false,
          topics: []
        }
      ])
    })
  );

  const iconRequest = page.waitForRequest('**/assets/icons/octicons/**');
  await page.route('**/assets/icons/octicons/**', () => {
    /* never answers */
  });

  await page.goto('/portfolio');
  await iconRequest;
};

/** The `console.error` calls of every page this tab has shown. */
const consoleErrorsOfTab = (page: Page): Promise<string[]> =>
  page.evaluate(
    (key) => JSON.parse(sessionStorage.getItem(key) ?? '[]'),
    CONSOLE_ERRORS_KEY
  );

test.describe('Octicon fetches and navigation', () => {
  test('should log no console error when a navigation cancels pending icon fetches', async ({
    page
  }) => {
    await openPortfolioWithPendingIcons(page);
    await page.goto('/home');

    await expect(page).toHaveURL(/\/home$/);
    expect(await consoleErrorsOfTab(page)).toEqual([]);
  });

  test('should log no console error when a slow navigation cancels pending icon fetches', async ({
    page
  }) => {
    await openPortfolioWithPendingIcons(page);

    // The document request of the next page is held back, so the old page
    // is left only after the directive's timer has run out.
    await page.route(
      (url) => url.pathname === '/home',
      async (route) => {
        await new Promise((resolve) =>
          setTimeout(resolve, SLOW_NAVIGATION_DELAY_MS)
        );
        await route.continue();
      }
    );
    await page.goto('/home');

    await expect(page).toHaveURL(/\/home$/);
    expect(await consoleErrorsOfTab(page)).toEqual([]);
  });
});
