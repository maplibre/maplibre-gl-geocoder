import {
  describe,
  beforeEach,
  beforeAll,
  afterEach,
  afterAll,
  test,
  expect,
} from "vitest";
import { chromium, type Browser, type Page } from "playwright";
import http, { Server } from "http";
import st from "st";
import { AddressInfo } from "net";

let server: Server;
let browser: Browser;
let page: Page;

// Playwright CSS locators pierce open shadow roots, so no special combinator is needed
const input = ".maplibregl-ctrl-geocoder--input";
const result = ".maplibregl-ctrl-geocoder--result";
const resultTitle = ".maplibregl-ctrl-geocoder--result-title";

describe("Browser tests", () => {
  beforeAll(async () => {
    server = http.createServer(st(process.cwd()));
    await new Promise<void>((resolve) => server.listen(resolve));

    browser = await chromium.launch();
  });

  beforeEach(async () => {
    page = await browser.newPage();
    const port = (server.address() as AddressInfo).port;

    await page.goto(
      `http://localhost:${port}/test/integration/browser/fixtures/land-shadow-dom.html`,
      { waitUntil: "domcontentloaded" },
    );
  });

  afterEach(async () => {
    await page.close();
  });

  afterAll(async () => {
    await browser.close();
    if (server) {
      server.close();
    }
  });

  test("Input does not clear when used in a nested shadow DOM", async () => {
    await page.locator(input).focus();
    await page.keyboard.type("england");
    await page.keyboard.press("Enter");

    await page.locator(result).first().waitFor({ state: "visible" });

    const results = await page.locator(resultTitle).allTextContents();

    expect(results).toEqual(["Queen Street", "London"]);
  });

  test("Show most recent search results after selecting a result and clicking on geocoder again", async () => {
    await page.locator(input).focus();
    await page.keyboard.type("england");
    await page.keyboard.press("Enter");

    await page.locator(result).first().waitFor({ state: "visible" });

    await page.locator(result).nth(1).click();

    await page.locator(input).click();

    expect(await page.locator(result).count()).toBe(2);
  });
});
