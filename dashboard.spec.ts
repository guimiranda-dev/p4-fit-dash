import { test, expect } from "@playwright/test";
test.use({ channel: "chrome" });
for (const width of [1440, 390]) {
  test("Navegação " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    const sampleRule = {
      enabled: true,
      divideCategory: true,
      divideGender: true,
      criteria: [{ metric: "time", direction: "min" }],
      completion: null,
    };
    await page.route("**/api/tests?**", (route) =>
      route.fulfill({
        json: {
          description: "Teste de exemplo",
          hasTime: true,
          rankingConfig: sampleRule,
        },
      }),
    );
    await page.route("**/api/test-ranking?**", (route) =>
      route.fulfill({
        json: {
          available: true,
          rule: sampleRule,
          rows: [],
        },
      }),
    );
    await page.goto("http://127.0.0.1:3042/previa");
    await expect(page.locator(".recharts-area-curve")).toBeVisible();
    await page.screenshot({
      path: "/tmp/p4-" + width + ".png",
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.getByRole("combobox").selectOption("30");
    await page.getByText("156").waitFor();
    await page.getByText("Ver competições").click();
    await expect(page.locator("h1")).toHaveText("Performance Week");
    if (width < 1100) await page.getByLabel("Menu", { exact: true }).click();
    await page.getByText("Ranking de testes", { exact: true }).click();
    await expect(page.locator("h1")).toHaveText("Ranking de testes");
    await page.getByText("P4 Sport 1.0").click();
    await page.getByRole("button", { name: "Fitness" }).click();
    await expect(
      page.getByRole("heading", { name: /Masculino|Feminino/ }),
    ).toHaveCount(2);
    await expect(page.locator("button[aria-pressed=true]")).toHaveText(
      "Fitness",
    );
    await page.screenshot({
      path: "/tmp/rank-" + width + ".png",
      fullPage: true,
    });
  });
}
test("Acesso administrativo", async ({ page, context, request }) => {
  const url = "http://127.0.0.1:3042";
  await context.addCookies([{ name: "p4_session", value: "invalid", url }]);
  await page.goto(url);
  await expect(page.getByText("Entrar com Google")).toBeVisible();
  await expect(page.locator("nav")).toHaveCount(0);
  const headers = { origin: url, "x-p4-action": "session" };
  expect((await request.post(url + "/api/session", { headers })).status()).toBe(
    401,
  );
  expect(
    (
      await request.post(url + "/api/session", {
        headers: { ...headers, origin: "https://example.org" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (await request.delete(url + "/api/session", { headers })).status(),
  ).toBe(200);
});
test("Busca de alunos e acesso restrito", async ({ page, request }) => {
  const url = "http://127.0.0.1:3042";
  expect((await request.get(url + "/api/students")).status()).toBe(401);
  await page.goto(url + "/previa#alunos");
  const field = page.getByRole("searchbox");
  await field.fill("béatriz");
  await expect(page.getByText("1 de 8 alunos")).toBeVisible();
  await field.fill("aluno0@");
  await expect(page.getByText("Marina Costa")).toBeVisible();
  await field.fill("inexistente");
  await expect(page.getByText("Nenhum aluno encontrado.")).toBeVisible();
});
for (const width of [1440, 390]) {
  test("Ordenação dos alunos " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("http://127.0.0.1:3042/previa#alunos");
    const first = page.locator("article b").first();
    await expect(first).toHaveText("Ana Martins");
    await page.getByRole("searchbox").fill("aluno");
    for (const [column, desc, asc] of [
      ["Aluno", "Rafael Mendes", "Ana Martins"],
      ["Cadastro", "Pedro Nunes", "Marina Costa"],
      ["Último login", "Marina Costa", "Pedro Nunes"],
    ]) {
      const button = page.getByRole("button", {
        name: new RegExp("^" + column + ","),
      });
      for (const [direction, name] of [
        ["decrescente", desc],
        ["crescente", asc],
      ]) {
        await button.click();
        await expect(button).toHaveAccessibleName(
          column + ", ordem " + direction,
        );
        await expect(first).toHaveText(name);
      }
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
}
test("Iniciais na lista de alunos", async ({ page }) => {
  await page.goto("http://127.0.0.1:3042/previa#alunos");
  await page.getByRole("searchbox").fill("Marina Costa");
  await expect(page.locator("article .avatar")).toHaveText("MC");
});
for (const width of [1440, 390]) {
  test("Ficha do aluno " + width, async ({ page, request }) => {
    const base = "http://127.0.0.1:3042";
    expect((await request.get(base + "/api/students/demo-0")).status()).toBe(
      401,
    );
    await page.setViewportSize({ width, height: 950 });
    await page.goto(base + "/previa#alunos");
    await page.getByRole("searchbox").fill("marina");
    await page.getByText("Marina Costa").click();
    await expect(page.getByText("Atividades recentes")).toBeVisible();
    await page.getByRole("button", { name: "Hipertrofia" }).click();
    await expect(page.locator(".recharts-area-curve")).toHaveCount(2);
    await page.screenshot({
      path: "/tmp/profile-" + width + ".png",
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.getByLabel("Exercício").selectOption("Supino");
    await expect(page.getByText(/O gráfico aparece/)).toBeVisible();
    await page.getByRole("button", { name: "Condicionamento" }).click();
    await expect(page.getByText("Histórico · 4")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page
      .getByLabel("Categoria e divisão")
      .selectOption("Fitness · Feminino");
    await expect(page.getByText("Histórico · 1")).toBeVisible();
    await page.getByText("Voltar aos alunos").click();
    await expect(page.getByRole("searchbox")).toHaveValue("marina");
  });
}
for (const width of [1440, 390])
  test("Competições " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 910 });
    await page.goto("http://127.0.0.1:3042/previa#performance-week");
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await button("Em andamento").click();
    await page.getByText("Desafio de dezembro").click();
    await expect(button("Excluir")).toHaveCount(0);
    await button("Fechar").click();
    await button("Todas").click();
    await page.screenshot({
      path: "/tmp/editions-" + width + ".png",
      fullPage: true,
    });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await button("Nova competição").click();
    await page.getByLabel("Nome da competição").fill("Teste de edição");
    await page.getByLabel("Data de início").fill("2027-02-01");
    await page.getByLabel("Data de fim").fill("2027-02-01");
    await button("Criar rascunho").click();
    await expect(page.getByText(/posterior à inicial/)).toBeVisible();
    await page.getByLabel("Data de fim").fill("2027-02-07");
    await expect(page.getByText(/35 pontos/)).toBeVisible();
    await button("Criar rascunho").click();
    await page.getByText("Teste de edição").click();
    await page.getByLabel("Nome da competição").fill("Fevereiro");
    await button("Salvar alterações").click();
    await page.getByRole("searchbox").fill("fevereiro");
    await page.getByText("Fevereiro", { exact: true }).click();
    await button("Excluir").click();
    await button("Cancelar").click();
    await button("Excluir").click();
    await button("Confirmar exclusão").click();
    await expect(page.getByText("Rascunho excluído.")).toBeVisible();
  });
test("Publicação e encerramento", async ({ page }) => {
  await page.goto("http://127.0.0.1:3042/previa#performance-week");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.getByText("Performance Week de janeiro").click();
  await expect(button("Publicar e iniciar")).toBeDisabled();
  await button("Fechar").click();
  await page.getByText("Desafio de dezembro").click();
  await button("Encerrar competição").click();
  await button("Confirmar encerramento").click();
  await page.getByText("Desafio de dezembro").click();
  await expect(button("Encerrar competição")).toHaveCount(0);
  await button("Fechar").click();
  await button("Nova competição").click();
  await page.getByLabel("Nome da competição").fill("Semana de teste");
  await page.getByLabel("Data de início").fill("2025-01-01");
  await page.getByLabel("Data de fim").fill("2035-01-01");
  await button("Criar rascunho").click();
  await page.getByText("Semana de teste").click();
  await button("Publicar e iniciar").click();
  await button("Cancelar").click();
  await button("Publicar e iniciar").click();
  await button("Confirmar publicação").click();
  await page.getByText("Semana de teste").click();
  await expect(button("Excluir")).toHaveCount(0);
  await button("Encerrar competição").click();
  await button("Confirmar encerramento").click();
  await expect(page.getByText("Competição encerrada.")).toBeVisible();
});
for (const width of [1440, 390])
  test("Ranking e calendário " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("http://127.0.0.1:3042/previa#performance-week");
    await page.getByText("Ver ranking").click();
    await page
      .getByRole("searchbox", { name: "Buscar participante" })
      .fill("Pedro");
    await page.getByRole("button", { name: /Pedro Nunes/ }).click();
    await expect(page.locator("tbody tr")).toHaveCount(10);
    await expect(page.locator("tbody tr").first()).toContainText("0/5");
    await page.getByRole("searchbox", { name: "Buscar participante" }).fill("");
    await page.getByRole("button", { name: /Marina Costa/ }).click();
    await expect(page.locator("tbody tr")).toHaveCount(10);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.screenshot({
      path: "/tmp/board-" + width + ".png",
      fullPage: true,
    });
    await page.getByText("← Todas as competições").click();
    await page.getByText("Resultado final").click();
    await expect(page.getByText("Classificação final")).toBeVisible();
    await page.goto("http://127.0.0.1:3042/previa#alunos/demo-0");
    await page
      .locator("section")
      .getByRole("button", { name: "Performance Week" })
      .click();
    await page.locator("summary").first().click();
    await expect(page.getByText("Ver classificação").first()).toBeVisible();
  });
test("Cadastro e configuração de teste", async ({ page }) => {
  let saved: Record<string, unknown> | undefined;
  await page.route("**/api/tests", async (route) => {
    if (route.request().method() === "POST") {
      saved = route.request().postDataJSON();
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({
      json: [{ group: "test", id: "9", categories: [] }],
    });
  });
  await page.goto("http://127.0.0.1:3042/previa");
  await page.getByText("Ranking de testes", { exact: true }).click();
  await page.getByRole("button", { name: "Novo teste" }).click();
  await page.getByLabel("Número do teste").fill("9");
  await page.getByLabel("Descrição").fill("Teste de exercício");
  await page.getByLabel("Repetições", { exact: true }).check();
  await page.getByLabel("Habilitar ranking para este teste").check();
  await page.getByRole("button", { name: "Adicionar critério" }).click();
  await page.getByLabel("Usar condição de conclusão").check();
  await page.getByLabel("Meta de conclusão").fill("100");
  await page.getByLabel("Incluir quem não concluiu").check();
  await page.getByRole("button", { name: "Adicionar critério" }).last().click();
  await page.getByRole("button", { name: "Salvar teste" }).click();
  await expect.poll(() => saved).toBeDefined();
  expect(saved).toMatchObject({
    group: "test",
    id: "9",
    version: null,
    input: {
      description: "Teste de exercício",
      hasReps: true,
      ranking: {
        enabled: true,
        criteria: [{ metric: "reps", direction: "max" }],
        completion: {
          metric: "reps",
          threshold: 100,
          includeIncomplete: true,
          incompleteCriteria: [{ metric: "reps", direction: "max" }],
        },
      },
    },
  });
  await expect(page.getByText("P4 Sport 9.0")).toBeVisible();
});
test("Editar teste preservando os dados do cadastro", async ({ page }) => {
  const calls: unknown[] = [];
  await page.route("**/api/tests?**", (route) =>
    route.fulfill({
      json: {
        description: "Teste existente",
        hasReps: true,
        hasWeight: true,
        categories: {
          "Challenge 1": {
            name: "Challenge 1.0",
            value: "ch1",
            man: 40,
            woman: 30,
          },
        },
        rankingConfig: {
          enabled: true,
          divideCategory: true,
          divideGender: true,
          criteria: [{ metric: "reps", direction: "max" }],
        },
        _dashVersion: 3,
      },
    }),
  );
  await page.route("**/api/test-ranking?**", (route) =>
    route.fulfill({
      json: {
        available: true,
        rule: { criteria: [{ metric: "reps", direction: "max" }] },
        rows: [],
      },
    }),
  );
  await page.route("**/api/tests", (route) => {
    if (route.request().method() === "POST") {
      calls.push(route.request().postDataJSON());
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto("http://127.0.0.1:3042/previa");
  await page.getByText("Ranking de testes", { exact: true }).click();
  await page.getByRole("button", { name: "P4 Sport 1.0" }).click();
  await page.getByRole("button", { name: "Editar teste e ranking" }).click();
  await expect(page.getByLabel("Descrição")).toHaveValue("Teste existente");
  await expect(page.getByLabel("Challenge 1.0", { exact: true })).toBeChecked();
  await page.getByLabel("Descrição").fill("Atualizado");
  await page.getByRole("button", { name: "Salvar teste" }).click();
  await expect.poll(() => calls.length).toBe(1);
  expect(calls[0]).toMatchObject({
    group: "test",
    id: "1",
    version: 3,
    input: {
      description: "Atualizado",
      categories: [{ key: "Challenge 1", value: "ch1", man: 40, woman: 30 }],
    },
  });
});
