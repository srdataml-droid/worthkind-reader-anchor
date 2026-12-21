import { CapabilityRegistry } from '../core/capability-registry';
import type { BookFormat, BookRecord, ParsedBook } from '../domain/book';
import { parsePdf } from './pdf-content';
import { parseEpub } from './epub-content';
import { parseTxt } from './txt-content';

type DocumentParser = (book: BookRecord) => Promise<ParsedBook>;

// Keep the existing document parsers in the application bundle and preserve the
// same PDF worker initialization and offline asset behavior.
const parsers = new CapabilityRegistry<BookFormat, DocumentParser>([
  { id: 'pdf', apiVersion: 1, load: () => parsePdf },
  { id: 'epub', apiVersion: 1, load: () => parseEpub },
  { id: 'txt', apiVersion: 1, load: () => parseTxt },
]);

export async function parseLocalBook(book: BookRecord): Promise<ParsedBook> {
  const parser = await parsers.load(book.format);
  const parsed = await parser(book);
  if (parsed.format !== book.format) throw new Error('The document provider returned an incompatible format.');
  return parsed;
}
