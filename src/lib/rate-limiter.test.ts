import { describe, test, expect, beforeEach } from "bun:test";

// On réimporte le module à chaque test pour repartir d'un état propre
// Bun ne supporte pas jest.resetModules, donc on teste le comportement cumulatif

describe("rate-limiter", () => {
  // Chaque test utilise un IP différente pour isoler les compteurs
  let ipCounter = 0;
  function freshIp() {
    return `192.168.0.${++ipCounter}`;
  }

  test("autorise la première requête", async () => {
    const { checkRateLimit } = await import("./rate-limiter");
    const result = checkRateLimit(freshIp());
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(9);
  });

  test("autorise jusqu'à 10 requêtes", async () => {
    const { checkRateLimit } = await import("./rate-limiter");
    const ip = freshIp();
    for (let i = 0; i < 9; i++) {
      const r = checkRateLimit(ip);
      expect(r.allowed).toBe(true);
    }
    const last = checkRateLimit(ip);
    expect(last.allowed).toBe(true);
    expect(last.remaining).toBe(0);
  });

  test("bloque la 11e requête", async () => {
    const { checkRateLimit } = await import("./rate-limiter");
    const ip = freshIp();
    for (let i = 0; i < 10; i++) {
      checkRateLimit(ip);
    }
    const result = checkRateLimit(ip);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  test("des IPs différentes ont des compteurs indépendants", async () => {
    const { checkRateLimit } = await import("./rate-limiter");
    const ip1 = freshIp();
    const ip2 = freshIp();
    for (let i = 0; i < 10; i++) checkRateLimit(ip1);
    // ip1 bloquée
    expect(checkRateLimit(ip1).allowed).toBe(false);
    // ip2 non affectée
    expect(checkRateLimit(ip2).allowed).toBe(true);
  });

  test("remaining décroît correctement", async () => {
    const { checkRateLimit } = await import("./rate-limiter");
    const ip = freshIp();
    expect(checkRateLimit(ip).remaining).toBe(9);
    expect(checkRateLimit(ip).remaining).toBe(8);
    expect(checkRateLimit(ip).remaining).toBe(7);
  });
});
