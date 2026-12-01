export type Folder = { id: string; name: string; books: string[]; parentId?: string | null };
export function parentOf(folder: Folder): string | null;
export function validateFolders(value: unknown): value is Folder[];
export function folderPath(folders: readonly Folder[], id: string | null): Folder[];
export function createFolder(folders: readonly Folder[], id: string, name: string, parentId?: string | null): Folder[];
export function renameFolder(folders: readonly Folder[], id: string, name: string): Folder[];
export function moveFolder(folders: readonly Folder[], id: string, parentId: string | null): Folder[];
export function deleteFolder(folders: readonly Folder[], id: string): Folder[];
export function setFolderBooks(folders: readonly Folder[], id: string, bookIds: readonly string[]): Folder[];
export function setBookFolders(folders: readonly Folder[], bookId: string, selectedIds: readonly string[]): Folder[];
export function removeBookReferences(folders: readonly Folder[], bookIds: readonly string[]): Folder[];

export function visibleFolders(folders: readonly Folder[], expanded: ReadonlySet<string>): { folder: Folder; depth: number; hasChildren: boolean }[];
export function appendFolderBooks(folders: readonly Folder[], id: string, bookIds: readonly string[]): Folder[];
