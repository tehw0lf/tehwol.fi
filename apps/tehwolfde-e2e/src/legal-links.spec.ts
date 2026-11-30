import type { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';

const legalLinks = [
  { name: 'Impressum', href: 'https://legal.tehwolf.de/impressum' },
  { name: 'Datenschutz', href: 'https://legal.tehwolf.de/datenschutz' }
];

const expectLegalLink = async (link: Locator, href: string): Promise<void> => {
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', href);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
};

const box = async (locator: Locator) => {
  const result = await locator.boundingBox();
  if (result === null) {
    throw new Error('element has no bounding box');
  }
  return result;
};

const switchToGerman = async (page: Page): Promise<void> => {
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .locator('button.language-button')
    .click();
  await page
    .locator('.mat-mdc-menu-panel')
    .getByRole('menuitemradio', { name: 'Deutsch' })
    .click();
  // The labels change once the translation file has arrived, not on the click.
  await expect(page.locator('h1')).toContainText('Willkommen');
};

test.describe('Legal links in the toolbar', () => {
  // The two edges of each layout: the narrowest toolbar, the last width with
  // stacked links, the first with the links side by side, and a wide window.
  const layouts = [
    { width: 1352, stacked: true },
    { width: 1591, stacked: true },
    { width: 1592, stacked: false },
    { width: 1920, stacked: false }
  ];

  for (const { width, stacked } of layouts) {
    test(`should fit ${stacked ? 'stacked' : 'side by side'} at ${width}px in both languages`, async ({
      page
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');
      await expect(page.locator('h1')).toContainText('Welcome');

      const mainNav = page.getByRole('navigation', { name: 'Main navigation' });
      const switcher = mainNav.locator('button.language-button');
      const englishSwitcher = await box(switcher);

      for (const language of ['English', 'Deutsch']) {
        if (language === 'Deutsch') {
          await switchToGerman(page);
        }

        for (const { name, href } of legalLinks) {
          await expectLegalLink(mainNav.getByRole('link', { name }), href);
        }

        const first = await box(
          mainNav.getByRole('link', { name: 'Impressum' })
        );
        const second = await box(
          mainNav.getByRole('link', { name: 'Datenschutz' })
        );
        const lastRouteLink = await box(
          mainNav.locator('.nav-links button').last()
        );
        const themeToggle = await box(
          mainNav.locator('button#light, button#dark')
        );

        if (stacked) {
          expect(second.y).toBeGreaterThanOrEqual(first.y + first.height);
          expect(second.x).toBeCloseTo(first.x, 0);
        } else {
          expect(second.x).toBeGreaterThanOrEqual(first.x + first.width);
          expect(second.y).toBeCloseTo(first.y, 0);
        }
        for (const link of [first, second]) {
          // WCAG 2.5.8 minimum target size.
          expect(link.height).toBeGreaterThanOrEqual(24);
          expect(link.x).toBeGreaterThanOrEqual(
            lastRouteLink.x + lastRouteLink.width
          );
          expect(link.x + link.width).toBeLessThanOrEqual(themeToggle.x);
        }

        // Neither the route links nor the page may have to scroll for them.
        const overflow = await page.evaluate(() =>
          [
            document.querySelector('tehw0lf-desktop .nav-links'),
            document.querySelector('tehw0lf-desktop .nav-row'),
            document.documentElement
          ].map((element) =>
            element ? element.scrollWidth - element.clientWidth : null
          )
        );
        expect(overflow).toEqual([0, 0, 0]);
      }

      expect(
        Math.abs((await box(switcher)).x - englishSwitcher.x)
      ).toBeLessThanOrEqual(1);
    });
  }

  // The two themes differ in density: only the light one shows Material's touch
  // target, which reaches beyond a small button.
  for (const theme of ['dark', 'light']) {
    test(`should give each stacked link its whole area in the ${theme} theme`, async ({
      page
    }) => {
      await page.setViewportSize({ width: 1352, height: 800 });
      await page.goto('/');
      const mainNav = page.getByRole('navigation', { name: 'Main navigation' });
      if (theme === 'light') {
        await mainNav.locator('button#light').click();
        await expect(page.locator('body')).toHaveClass(/light/);
      }

      // The label covers the middle of a link, so a touch target reaching over
      // it only shows beside the label: the whole area is sampled for which
      // link receives the click.
      for (const { name, href } of legalLinks) {
        const link = mainNav.getByRole('link', { name });
        const receivers = await link.evaluate((element) => {
          const { x, y, width, height } = element.getBoundingClientRect();
          const hits = new Set<string>();
          for (let dx = 1; dx < width; dx += 2) {
            for (let dy = 1; dy < height; dy += 2) {
              // Null outside the rounded corners.
              const anchor = document
                .elementFromPoint(x + dx, y + dy)
                ?.closest('a');
              if (anchor) {
                hits.add(anchor.href);
              }
            }
          }
          return [...hits];
        });
        expect(receivers).toEqual([href]);
      }
    });
  }
});

test.describe('Legal links in the side navigation', () => {
  for (const { name, href } of legalLinks) {
    test(`should open ${name} in a new tab and close the sidenav`, async ({
      page,
      context
    }) => {
      // The test is about this app, so the other site is never requested.
      await context.route('https://legal.tehwolf.de/**', (route) =>
        route.fulfill({ status: 200, contentType: 'text/html', body: '' })
      );
      await page.setViewportSize({ width: 360, height: 740 });
      await page.goto('/');
      await expect(page.locator('tehw0lf-home')).toBeAttached();
      await page.locator('tehw0lf-desktop button#menu').click();

      const sidenav = page.locator('mat-sidenav');
      await expect(sidenav).toHaveClass(/mat-drawer-opened/);
      const link = sidenav.getByRole('link', { name });
      await expectLegalLink(link, href);

      const popup = page.waitForEvent('popup');
      await link.click();

      await expect(await popup).toHaveURL(href);
      await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);
    });
  }
});
