import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

/** Incidents worked the way an on-call engineer works them: from the alert to the post-incident report. */

const command = async (page: Page, line: string) => {
  const input = page.getByLabel("Command", { exact: true });
  await input.click();
  await input.fill(line);
  await input.press("Enter");
  await expect(input).toHaveAttribute("aria-busy", "false", { timeout: 30_000 });
};

const query = async (page: Page, sql: string) => {
  const editor = page.locator(".cm-content");
  await editor.click();
  await editor.fill(sql);
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByRole("button", { name: "Run", exact: true })).toBeEnabled({ timeout: 30_000 });
};

const signUp = async (page: Page) => {
  await page.goto("/register");
  await page.getByLabel("Name").fill("On Call");
  await page.getByLabel("Email").fill(`oncall-${randomUUID()}@dsa.test`);
  await page.getByLabel("Password").fill("a-long-enough-e2e-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("/");
};

test("an incident: the alert, the investigation, a wrong fix, the right one, the report and the history", async ({ page }) => {
  await signUp(page);
  await page.getByRole("link", { name: "Incidents", exact: true }).click();
  await page.getByRole("link", { name: /Order API returning HTTP 500 errors/ }).click();

  // ---- the page: the alert and nothing else ----------------------------------------------------
  await expect(page.getByText("Current error rate: 8.3%")).toBeVisible();
  await expect(page.getByLabel("Command", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Investigate" }).click();

  // ---- the server lives at the alert's time, and the evidence is in its logs -------------------
  await expect(page.getByLabel("Command", { exact: true })).toBeEnabled({ timeout: 60_000 });
  const terminal = page.getByRole("log", { name: "Linux terminal" });
  await command(page, "date -u +%H:%M");
  await expect(terminal).toContainText(/02:1\d/);
  await command(page, "grep PricingError /var/log/webapp/app.log | tail -n 1");
  await expect(terminal).toContainText("unit price is null");
  await expect(page.getByText(/HTTP 5xx rate 8\.3%/)).toBeVisible();

  // ---- a production action waits for a "y" ----------------------------------------------------
  await command(page, "rm -f /tmp/e2e-scratch");
  await expect(terminal).toContainText("This is production. It deletes files");
  await expect(page.getByText("Run it anyway? [y/N]", { exact: true })).toBeVisible();
  await command(page, "n");
  await expect(terminal).toContainText("Not run.");

  // ---- a hint costs points, and comes concept first --------------------------------------------
  await page.getByRole("button", { name: "Show a hint (−5 points, 3 left)" }).click();
  await expect(page.getByRole("heading", { name: "Hints (1 used)" })).toBeVisible();
  await expect(page.getByText("The idea")).toBeVisible();

  // ---- a wrong fix: the errors stop, the monitoring says why that is not a fix ------------------
  await query(page, "UPDATE products SET price = 0 WHERE price IS NULL;");
  await expect(page.getByText(/Revenue anomaly: 37 products/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Changes to production (1)" })).toBeVisible();
  await page.getByRole("radio", { name: /price sync stored/ }).check();
  await expect(page.getByRole("button", { name: "Resolve incident" })).toBeDisabled();
  await page.getByRole("radio", { name: /Validate the feed/ }).check();
  await page.getByRole("button", { name: "Resolve incident" }).click();
  await expect(page.getByText(/has not recovered yet/)).toBeVisible();

  // ---- the right fix: the last known-good prices --------------------------------------------------
  await query(
    page,
    `UPDATE products p SET price = h.price
  FROM (SELECT DISTINCT ON (product_id) product_id, price FROM price_history WHERE price IS NOT NULL ORDER BY product_id, valid_from DESC) h
 WHERE p.id = h.product_id AND p.price = 0;`,
  );
  await expect(page.getByText("No alerts firing.")).toBeVisible();
  await query(page, "SELECT count(*) FROM products WHERE price IS NULL;");
  await page.getByRole("button", { name: "Resolve incident" }).click();

  // ---- the report: the score and how it was earned, then the postmortem ---------------------------
  await expect(page.getByRole("heading", { name: "Post-incident report" })).toBeVisible();
  await expect(page.getByText(/Resolved after \d+ min/)).toBeVisible();
  const score = page.getByRole("region", { name: "Score" });
  await expect(score.getByRole("row", { name: /Safe fix 10 \/ 20/ })).toBeVisible(); // prices were given away on the way
  await expect(score.getByRole("row", { name: /Hints -5/ })).toBeVisible();
  await expect(score.getByRole("row", { name: /Wrong conclusions -5/ })).toBeVisible();
  for (const section of ["Summary", "Impact", "Timeline", "Root cause", "Contributing factors", "Detection", "Resolution", "Prevention", "Monitoring to add"])
    await expect(page.getByRole("heading", { name: section, exact: true })).toBeVisible();
  await expect(page.getByText("(made it worse)")).toBeVisible();
  const points = (await score.locator("p span").first().textContent())!;

  // ---- the queue and the history remember ---------------------------------------------------------
  await page.getByRole("link", { name: "Back to the incidents" }).click();
  await expect(page.getByText(new RegExp(`Resolved in \\d+ min · ${points} points`))).toBeVisible();
  await expect(page.getByText(`1 attempt · best score ${points}`)).toBeVisible();
  await page.getByRole("link", { name: "Your history and reports" }).click();
  await expect(page.getByRole("heading", { name: "Your incident history" })).toBeVisible();
  await page.getByRole("link", { name: "Report", exact: true }).click();
  await expect(page.getByRole("heading", { name: "INC-1001: Order API returning HTTP 500 errors" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Post-incident report" })).toBeVisible();

  // ---- and the incident can be played again, from a fresh server ----------------------------------
  await page.getByRole("link", { name: "Play INC-1001 again" }).click();
  await page.getByRole("button", { name: "Run it again" }).click();
  await expect(page.getByText("Investigating", { exact: true })).toBeVisible();
  await expect(page.getByText(/HTTP 5xx rate 8\.3%/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hints (0 used)" })).toBeVisible();
});

test("giving up ends the run with the answer and its report", async ({ page }) => {
  await signUp(page);
  await page.goto("/incidents/INC-1003");
  await page.getByRole("button", { name: "Investigate" }).click();
  await expect(page.getByLabel("Command", { exact: true })).toBeEnabled({ timeout: 60_000 });
  await command(page, "systemctl status webapp");

  page.once("dialog", (d) => void d.accept());
  await page.getByRole("button", { name: "Give up" }).click();
  await expect(page.getByText(/Gave up after \d+ min · 1 command ·/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Post-incident report" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Score" }).getByRole("row", { name: /Gave up -20/ })).toBeVisible();
  await expect(page.getByText(/none: you gave up/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Resolve incident" })).toHaveCount(0);

  await page.goto("/incidents/history");
  await expect(page.getByRole("row", { name: /INC-1003.*Gave up/ })).toBeVisible();
});
