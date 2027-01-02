import { describe, expect, it } from "vitest";

import { categoryLabel } from "@/lib/video/categories";

describe("categoryLabel", () => {
  it.each([
    ["Música", "Music"],
    ["Jogos", "Gaming"],
    ["Educação", "Education"],
    ["Entretenimento", "Entertainment"],
    ["Esportes", "Sports"],
    ["Notícias", "News"],
    ["Tecnologia", "Technology"],
    ["Outros", "Other"],
  ])("shows %s as %s", (name, label) => {
    expect(categoryLabel(name)).toBe(label);
  });

  it("keeps an unknown name as received", () => {
    expect(categoryLabel("Culinária")).toBe("Culinária");
  });
});
