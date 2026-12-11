import { expect, test, type Page } from "@playwright/test";

async function authenticate(page: Page) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.locator("#email").fill(process.env.test_admin_email ?? "");
  await page.locator("#password").fill(process.env.test_admin_password ?? "");
  await page
    .locator("form")
    .getByRole("button", { name: /sign in|entrar|login|iniciar/i })
    .click();
  await expect(page).not.toHaveURL(/\/login(?:\?.*)?$/, { timeout: 20_000 });
}

async function openOperationalApiAccess(page: Page) {
  await authenticate(page);
  await page.goto("/operation/api-access", { waitUntil: "domcontentloaded" });

  const workspaceSelect = page
    .getByRole("combobox")
    .filter({ hasText: /· (Operação|Comercial)$/ })
    .first();

  if ((page.viewportSize()?.width ?? 1440) < 768) {
    await page.getByRole("button", { name: /toggle sidebar/i }).click();
  }

  await expect(workspaceSelect).toBeVisible({ timeout: 15_000 });

  if (!/· Operação$/.test((await workspaceSelect.innerText()).trim())) {
    await workspaceSelect.click();
    const operationalWorkspace = page
      .getByRole("option")
      .filter({ hasText: /· Operação$/ })
      .first();

    if ((await operationalWorkspace.count()) === 0) {
      await page.keyboard.press("Escape");
      return false;
    }

    await operationalWorkspace.click();
    await expect(workspaceSelect).toContainText("· Operação");
  }

  await page.goto("/operation/api-access", { waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("heading", { name: "Acesso à API operacional" }),
  ).toBeVisible();
  return true;
}

test.describe("operational API access", () => {
  test("manages a workspace key and keeps the documentation available", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    expect(
      await openOperationalApiAccess(page),
      "Operational workspace must be available",
    ).toBe(true);

    await page.getByRole("tab", { name: "Documentação" }).click();
    await expect(
      page.getByRole("heading", { name: "Referência da API" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: "GET /attendances Consultar atendimentos",
        exact: true,
      }),
    ).toHaveAttribute("aria-expanded", "false");
    await page
      .getByRole("button", {
        name: "GET /messages Consultar mensagens",
        exact: true,
      })
      .click();
    await page.getByRole("tab", { name: "Resposta 200", exact: true }).click();
    await expect(
      page.getByRole("tabpanel", { name: "Resposta 200" }),
    ).toContainText("currentAssignee");
    await expect(
      page.getByRole("tabpanel", { name: "Resposta 200" }),
    ).not.toContainText('"author"');
    await page
      .getByRole("button", {
        name: "GET /attendances/changes Sincronizar alterações",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("button", {
        name: "GET /messages Consultar mensagens",
        exact: true,
      }),
    ).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByText("60 chamadas", { exact: false })).toBeVisible();
    await expect(
      page.getByText("X-API-Key", { exact: false }).first(),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Chaves" }).click();

    await expect(
      page.getByRole("heading", { name: "Nova chave de leitura" }),
    ).toBeVisible();
    const integrationName = `E2E API ${Date.now()}`;
    await page.getByLabel("Nome da integração").fill(integrationName);
    const creation = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        response.url().includes("/api-keys"),
    );
    await page
      .getByRole("button", { name: "Criar chave", exact: true })
      .click();
    const createdResponse = await creation;
    expect(createdResponse.status()).toBe(201);
    const created = await createdResponse.json();
    const apiOrigin = new URL(createdResponse.url()).origin;
    const workspaceId = created.apiKey.workspaceId;
    const root =
      apiOrigin + "/integrations/operation/v1/workspaces/" + workspaceId;

    const cleanupToken = await page.evaluate(() =>
      localStorage.getItem("token"),
    );
    try {
      const secretAlert = page
        .getByRole("alert")
        .filter({ hasText: "Chave criada" });
      await expect(secretAlert).toBeVisible({ timeout: 20_000 });
      await expect(secretAlert.locator("code")).toHaveText(
        /^opk_[a-f0-9]{64}$/,
      );
      await expect(
        secretAlert.getByRole("button", { name: "Copiar segredo" }),
      ).toBeVisible();
      await secretAlert.getByRole("button", { name: /Fechar|Close/i }).click();
      await expect(secretAlert).toHaveCount(0);

      const row = page
        .getByText(integrationName, { exact: true })
        .locator("xpath=../../..");
      await expect(row).toBeVisible();
      const routes = ["/attendances", "/attendances/changes", "/messages"];
      let cases = 0;
      const query = async (
        route: string,
        parameters: Record<string, string | number> = {},
        key: string | null = created.key,
      ) => {
        const response = await page.request.get(root + route, {
          params: parameters,
          headers: key ? { "X-API-Key": key } : {},
        });
        cases++;
        return response;
      };
      const check = async (
        route: string,
        params: Record<string, string | number>,
        status: number,
      ) => {
        const response = await query(route, params);
        expect(response.status(), route + " validation").toBe(status);
        return response;
      };

      const probe = await query("/messages", { limit: 1 });
      const remaining = Number(probe.headers()["x-ratelimit-remaining"]);
      if (probe.status() === 429 || remaining < 59) {
        const reset = Number(probe.headers()["x-ratelimit-reset"]);
        const wait = Math.min(
          61_000,
          Math.max(1_000, reset * 1000 - Date.now() + 1000),
        );
        console.log(
          "Waiting for the existing workspace quota window before edge cases",
        );
        await new Promise((resolve) => setTimeout(resolve, wait));
      }

      for (const route of routes) {
        const good = await check(route, { limit: 1 }, 200);
        expect(good.headers()["cache-control"]).toBe("no-store");
        expect(good.headers()["x-ratelimit-limit"]).toBe("60");
        const body = await good.json();
        expect(Array.isArray(body.items)).toBe(true);
        expect((await query(route, {}, null)).status()).toBe(401);
        expect((await query(route, {}, "invalid")).status()).toBe(401);
        for (const params of [
          { limit: 0 },
          { limit: 1.5 },
          { limit: 201 },
          { unexpected: 1 },
        ]) {
          await check(route, params, 400);
        }
        const wrong = await page.request.get(
          root.replace(workspaceId, "00000000-0000-4000-8000-000000000001") +
            route,
          { headers: { "X-API-Key": created.key } },
        );
        expect(wrong.status()).toBe(401);
        cases++;
      }

      for (const route of ["/attendances", "/messages"]) {
        for (const params of [
          { page: 0 },
          { page: 1.5 },
          { phone: "invalid" },
          { customerId: "not-uuid" },
        ]) {
          await check(route, params, 400);
        }
        const empty = await check(
          route,
          { customerId: "00000000-0000-4000-8000-000000000001" },
          200,
        );
        expect((await empty.json()).items).toEqual([]);
        const last = await check(route, { page: 1000000 }, 200);
        expect((await last.json()).items).toEqual([]);
        const first = await (await check(route, { limit: 1 }, 200)).json();
        const second = await (
          await check(route, { limit: 1, page: 2 }, 200)
        ).json();
        if (first.items.length && second.items.length)
          expect(first.items[0].id).not.toBe(second.items[0].id);
      }

      await check("/attendances", { status: "INVALID" }, 400);
      await check(
        "/attendances",
        {
          createdFrom: "2026-12-02T00:00:00Z",
          createdTo: "2026-12-01T00:00:00Z",
        },
        400,
      );
      await check("/attendances", { updatedFrom: "2026-12-01" }, 400);
      await check("/messages", { limit: 101 }, 400);
      await check("/messages", { occurredFrom: "2026-12-01" }, 400);
      await check(
        "/messages",
        {
          occurredFrom: "2026-12-02T00:00:00Z",
          occurredTo: "2026-12-01T00:00:00Z",
        },
        400,
      );
      const messages = await (
        await check("/messages", { limit: 1 }, 200)
      ).json();
      if (messages.items.length) {
        const message = messages.items[0];
        expect(Object.keys(message)).toContain("currentAssignee");
        expect(Object.keys(message)).not.toContain("author");
        const filtered = await (
          await check(
            "/messages",
            {
              customerId: message.contact.id,
              conversationId: message.conversationId,
              phone: message.contact.phone,
            },
            200,
          )
        ).json();
        expect(
          filtered.items.every(
            (item: { conversationId: string }) =>
              item.conversationId === message.conversationId,
          ),
        ).toBe(true);
      }
      for (const cursor of ["invalid", "x".repeat(2049)]) {
        await check("/attendances/changes", { cursor }, 400);
      }
      const changes = await (
        await check("/attendances/changes", { limit: 1 }, 200)
      ).json();
      expect(typeof changes.nextCursor).toBe("string");
      await check(
        "/attendances/changes",
        { cursor: changes.nextCursor + "x" },
        400,
      );
      await check(
        "/attendances/changes",
        { cursor: changes.nextCursor, limit: 1 },
        200,
      );

      let throttled = false;
      for (let index = 0; index < 65; index++) {
        const response = await query(routes[index % routes.length], {
          limit: 1,
        });
        if (response.status() === 429) {
          expect(Number(response.headers()["retry-after"])).toBeGreaterThan(0);
          throttled = true;
          break;
        }
        expect(response.status()).toBe(200);
      }
      expect(throttled).toBe(true);
      for (const route of routes) await check(route, { limit: 1 }, 429);
      console.log(
        JSON.stringify({
          operationalApiEdgeCases: cases,
          routes: 3,
          realAuthentication: true,
          realRateLimit: true,
        }),
      );

      await row.getByRole("button", { name: "Revogar" }).click();
      await expect(page.getByRole("alertdialog")).toBeVisible();
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: "Revogar chave" })
        .click();
      await expect(
        page.getByText(integrationName, { exact: true }),
      ).toBeVisible();
      await expect(row.getByText(/^(Revogada|Revoked)$/)).toBeVisible({
        timeout: 20_000,
      });
      for (const route of routes)
        expect((await query(route)).status()).toBe(401);
    } finally {
      const revoked = await page.request.delete(
        apiOrigin +
          "/operation/workspaces/" +
          workspaceId +
          "/api-keys/" +
          created.apiKey.id,
        {
          headers: { Authorization: "Bearer " + cleanupToken },
        },
      );
      expect(revoked.status(), "Cleanup of test key").toBe(204);
    }
  });
});
