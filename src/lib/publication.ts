import type { Publication } from "../types/site";

export function authorName(author: string) {
  return author.replace(/[\s*†‡]+$/u, "");
}

export function isLeadAuthor(publication: Publication, name: string) {
  const index = publication.authors.findIndex((author) => authorName(author) === name);
  if (index === -1) return false;

  const author = publication.authors[index];
  const isCoFirst =
    publication.authorNote?.includes("* Equal contribution") &&
    publication.authors[0].includes("*") &&
    author.includes("*");

  return index === 0 || author.includes("†") || Boolean(isCoFirst);
}
