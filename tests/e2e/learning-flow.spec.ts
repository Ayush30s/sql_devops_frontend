import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

/**
 * The whole product in one pass, exactly as the brief describes it:
 * register → dashboard → SQL lesson → run → submit → verified → XP → Linux lesson →
 * terminal → commands → challenge → verified → progress → logout → back in with progress kept.
 */

const email = `e2e-${randomUUID()}@dsa.test`;
const password = "a-long-enough-e2e-password";
const name = "Asha E2E";

test.describe.configure({ mode: "serial" });

const signIn = async (page: Page) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  // The form navigates home itself; wait for that before driving the next page.
  await page.waitForURL("/");
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
};

const runInTerminal = async (page: Page, command: string) => {
  const input = page.getByLabel("Command", { exact: true });
  await input.click();
  await input.fill(command);
  await input.press("Enter");
  await expect(page.getByRole("log", { name: "Linux terminal" })).toContainText(command, { timeout: 30_000 });
};

test("a learner can register, learn, practise and come back", async ({ page }) => {
  // ---- register ------------------------------------------------------------------------------
  await page.goto("/register");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();

  // ---- dashboard -----------------------------------------------------------------------------
  await expect(page.getByRole("heading", { name: `Welcome, Asha.` })).toBeVisible();
  await expect(page.getByText("Start here")).toBeVisible();

  // ---- SQL lesson ----------------------------------------------------------------------------
  await page.getByRole("link", { name: "Read the lesson" }).click();
  await expect(page.getByRole("heading", { name: "What is SQL?", level: 1 })).toBeVisible();
  await expect(page.locator(".prose")).toContainText("SELECT");

  // a runnable example really runs against the dataset
  const firstBlock = page.locator(".code-block").first();
  await firstBlock.hover();
  await firstBlock.getByRole("button", { name: "Run" }).click();
  await expect(page.locator("table")).toBeVisible({ timeout: 30_000 });

  // ---- like the lesson, and review it at the end of the page ---------------------------------
  await page.getByRole("button", { name: "This helped" }).click();
  await expect(page.getByRole("button", { name: /Helpful/ })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Write a review" }).click();
  await page.getByRole("radio", { name: "4 stars" }).check();
  await page.getByLabel("Your review").fill("The bookstore tables made foreign keys click.");
  await page.getByRole("button", { name: "Post review" }).click();
  const review = page.locator("#reviews");
  await expect(review).toContainText("Asha E2E");
  await expect(review).toContainText("The bookstore tables made foreign keys click.");

  // ---- practice ------------------------------------------------------------------------------
  await page.getByRole("link", { name: /Practise this/ }).click();
  await expect(page.getByRole("heading", { name: "Look at every customer" })).toBeVisible();

  const editor = page.locator(".cm-content");
  await editor.click();
  await editor.fill("SELECT * FROM customers;");

  // what you typed survives leaving the page: over to the lesson and back keeps it
  await page.getByRole("link", { name: "Learn", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("What is SQL?");
  await page.getByRole("link", { name: /^Practice/ }).click();
  await expect(editor).toHaveText("SELECT * FROM customers;");

  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByText("Ran in")).toBeVisible({ timeout: 30_000 });

  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText("Correct.")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("+10 XP")).toBeVisible();
  await expect(page.getByText("Why this works")).toBeVisible();
  // the accepted answer comes with the model solution, free: full XP above, and nothing left to pay for
  await expect(page.getByRole("heading", { name: "Solution", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Show solution" })).toHaveCount(0);

  // progress is visible immediately
  await expect(page.getByRole("link", { name: /^Practice/ })).toContainText("1/10");

  // ---- getting it wrong afterwards says so in red, and it stays solved -------------------------
  await editor.fill("SELECT * FROM books;");
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText("Wrong answer.")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("You already solved this one, so it stays solved.")).toBeVisible();
  await expect(page.getByText("· solved", { exact: true })).toBeVisible();

  // ---- nothing moves on by itself: the next exercise is a click away -------------------------
  await page.waitForTimeout(6_000);
  await expect(page.getByRole("heading", { name: "Look at every customer" })).toBeVisible();
  await page.getByRole("button", { name: "Next: Browse the catalogue" }).click();
  await expect(page.getByRole("heading", { name: "Browse the catalogue" })).toBeVisible();

  // ---- a wrong answer is rejected with useful feedback ---------------------------------------
  await editor.click();
  await editor.fill("SELECT * FROM customers;");
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText("Not yet.")).toBeVisible({ timeout: 30_000 });

  await editor.fill("SELECT * FROM books;");
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByText("Correct.")).toBeVisible({ timeout: 30_000 });

  // ---- Linux: lesson, terminal, verified exercise ---------------------------------------------
  await page.goto("/learn/linux/files-dirs");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Files and directories");
  await page.getByRole("link", { name: /Practise this/ }).click();

  await expect(page.getByRole("heading", { name: "A place for backups" })).toBeVisible();
  await runInTerminal(page, "pwd");
  await expect(page.getByRole("log", { name: "Linux terminal" })).toContainText("/home/student");
  // the cursor stays in the terminal after Enter, so the next command needs no click
  await expect(page.getByLabel("Command", { exact: true })).toBeFocused();
  await page.keyboard.type("mkdir ~/backup");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("log", { name: "Linux terminal" })).toContainText("mkdir ~/backup");
  await page.getByRole("button", { name: "Check my work" }).click();
  await expect(page.getByText("Correct.")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText("Directory /home/student/backup exists")).toBeVisible();

  // ---- ranks: every fighter, lowest first, with yours marked -----------------------------------
  await page.locator("#sidebar").getByRole("link", { name: "Ranks" }).click();
  await expect(page.getByRole("heading", { name: "Ranks", level: 1 })).toBeVisible();
  await expect(page.locator("article.rk-poster")).toHaveCount(12);
  await expect(page.locator("article.rk-poster").first()).toContainText("BEGINNER");
  await expect(page.locator("article.rk-poster").last()).toContainText("% of the course");
  await expect(page.locator("article.rk-poster[data-current]")).toHaveCount(1);

  // ---- progress page --------------------------------------------------------------------------
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Your progress" })).toBeVisible();
  // the page is as tall as its content: the sidebar's long list scrolls inside and never stretches it
  const extra = await page.evaluate(() => document.documentElement.scrollHeight - Math.max(innerHeight, document.querySelector("main")!.getBoundingClientRect().height));
  expect(extra).toBeLessThanOrEqual(1);
  await expect(page.getByText(/[1-9]\d* exercises solved over \d+ day/)).toBeVisible();
  await expect(page.getByText("Level", { exact: true })).toBeVisible();
  await expect(page.getByText("Accuracy", { exact: true })).toBeVisible();
  await expect(page.getByText(/[1-9]\d* of \d+ exercises · \d+ of \d+ topics/).first()).toBeVisible();
  // the learner's own charts
  await expect(page.getByRole("img", { name: /Exercises solved and attempts made/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /Exercises solved per day over the last 8 weeks/ })).toBeVisible();
  await expect(page.getByText("First try", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /^(Continue|Start):/ }).first()).toBeVisible();

  // The review area reflects reality: either a queue, or an honest empty state.
  await page.goto("/review");
  await expect(page.getByRole("heading", { name: "Review" })).toBeVisible();
  await expect(page.getByText(/Nothing to review|second pass/).first()).toBeVisible();

  // ---- the leaderboard, the back button and the live counter ----------------------------------
  await expect(page.locator("#sidebar").getByText(/\d+ online/)).toBeVisible();
  await page.goto("/achievements");
  await page.goto("/leaderboard");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page).toHaveURL(/\/achievements/);

  await page.goto("/leaderboard");
  await expect(page.getByRole("heading", { name: "Leaderboard" })).toBeVisible();
  await expect(page.getByText("you", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Current streak" }).click();
  await expect(page).toHaveURL(/sort=streak/);

  // ---- sign out and back in: everything is still there ----------------------------------------
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page).toHaveURL(/\/login/);

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("/");
  await expect(page.getByRole("heading", { name: "Welcome back, Asha." })).toBeVisible();
  await page.goto("/learn/sql/what-is-sql/practice");
  await expect(page.getByRole("link", { name: /^Practice/ })).toContainText("2/10");
  await page.goto("/achievements");
  await expect(page.getByText("First query")).toBeVisible();
});

test("the SQL playground runs ad-hoc queries safely", async ({ page }) => {
  await signIn(page);

  await page.goto("/playground");
  const editor = page.locator(".cm-content");
  await editor.click();
  await editor.fill("SELECT title, price FROM books ORDER BY price DESC LIMIT 3;");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.locator("table")).toContainText("Designing Data-Intensive Applications", { timeout: 30_000 });

  // the application's own tables are not reachable from the sandbox
  await editor.fill("SELECT * FROM users;");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByRole("alert").first()).toContainText("does not exist", { timeout: 30_000 });

  // and dangerous statements are refused before they reach the server's database
  await editor.fill("COPY (SELECT 1) TO '/tmp/out.txt';");
  await page.getByRole("button", { name: "Run", exact: true }).click();
  await expect(page.getByRole("alert").first()).toContainText("not available in the practice sandbox");
});

test("focus mode and the theme toggle work", async ({ page }) => {
  await signIn(page);

  await page.goto("/learn/sql/what-is-sql");
  await expect(page.locator("#sidebar")).toBeVisible();
  await page.keyboard.press("Control+Shift+F");
  await expect(page.locator("body")).toHaveClass(/focus-mode/);
  await expect(page.locator("#sidebar")).toBeHidden();
  await page.keyboard.press("Control+Shift+F");
  await expect(page.locator("body")).not.toHaveClass(/focus-mode/);
  await expect(page.getByRole("button", { name: "Exit focus" })).toBeHidden();

  // Focus mode hides every control, so it must leave one visible way out (the only one on a phone).
  await page.keyboard.press("Control+Shift+F");
  await expect(page.locator("body")).toHaveClass(/focus-mode/);
  await page.getByRole("button", { name: "Exit focus" }).click();
  await expect(page.locator("body")).not.toHaveClass(/focus-mode/);
  await expect(page.locator("#sidebar")).toBeVisible();

  const wasDark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
  await page.getByRole("button", { name: "Theme" }).first().click();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.classList.contains("dark")))
    .toBe(!wasDark);
});
