/** The API stores the names in Portuguese; the interface is in English. */
const ENGLISH_NAMES: Record<string, string> = {
  Música: "Music",
  Jogos: "Gaming",
  Educação: "Education",
  Entretenimento: "Entertainment",
  Esportes: "Sports",
  Notícias: "News",
  Tecnologia: "Technology",
  Outros: "Other",
};

export function categoryLabel(name: string): string {
  return ENGLISH_NAMES[name] ?? name;
}
