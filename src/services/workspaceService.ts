import type { FramingRecipe, Language, UploadError, WorkspaceItem } from '../types/app';
import {
  MAX_FILE_SIZE,
  createSampleNegativeFile,
  importImageFile,
  isAcceptedImageFile,
} from '../utils/image';
import { saveLocalImageBlob } from '../utils/localImageStore';
import { createWorkspaceItem } from './workspaceState';

export interface ImportedFilesResult {
  importedItems: WorkspaceItem[];
  createdObjectUrls: Array<{ id: string; url: string }>;
}

export function validateImportFiles(files: File[]): UploadError {
  if (files.some((file) => !isAcceptedImageFile(file))) {
    return 'invalid_type';
  }

  if (files.some((file) => file.size > MAX_FILE_SIZE)) {
    return 'file_too_large';
  }

  return null;
}

export async function importWorkspaceFiles(
  files: File[],
  language: Language,
  activeRecipeTemplate?: FramingRecipe,
): Promise<ImportedFilesResult> {
  const importedItems: WorkspaceItem[] = [];
  const createdObjectUrls: Array<{ id: string; url: string }> = [];

  for (const file of files) {
    const objectUrl = URL.createObjectURL(file);

    try {
      const imported = await importImageFile(file, objectUrl, language);
      const item = createWorkspaceItem(
        imported.image,
        language,
        imported.exifOverrides,
        activeRecipeTemplate,
      );

      importedItems.push(item);
      createdObjectUrls.push({ id: item.id, url: objectUrl });

      await saveLocalImageBlob(item.id, file).catch(() => {
        // Keep session usable in memory if IndexedDB is blocked.
      });
    } catch {
      URL.revokeObjectURL(objectUrl);
    }
  }

  if (!importedItems.length) {
    throw new Error('No supported images could be imported.');
  }

  return {
    importedItems,
    createdObjectUrls,
  };
}

export async function importSampleNegative(
  language: Language,
  activeRecipeTemplate?: FramingRecipe,
): Promise<ImportedFilesResult> {
  const { file, exifOverrides } = await createSampleNegativeFile();
  const objectUrl = URL.createObjectURL(file);

  try {
    const imported = await importImageFile(file, objectUrl, language, exifOverrides);
    const item = createWorkspaceItem(
      imported.image,
      language,
      imported.exifOverrides,
      activeRecipeTemplate,
    );

    await saveLocalImageBlob(item.id, file).catch(() => null);

    return {
      importedItems: [item],
      createdObjectUrls: [{ id: item.id, url: objectUrl }],
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw error;
  }
}
