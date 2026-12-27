// lib/api/manage/bulkImport.ts
// Bulk import: upload a file (starts the check), poll the job, then save it.

import { apiFetch } from "../client";
import { API_CONSTANTS } from "../constants";
import { importJobSchema, type ImportJob, type ImportKind } from "../schemas/bulk_import";

const PATH = "/api/admin/import";

export function importTemplateUrl(kind: ImportKind): string {
  return `${API_CONSTANTS.BASE_URL}${PATH}/${kind}/template`;
}

export async function uploadImport(kind: ImportKind, file: File): Promise<ImportJob> {
  const body = new FormData();
  body.append("file", file);
  // No Content-Type: the browser adds the multipart boundary itself.
  return importJobSchema.parse(
    await apiFetch(`${PATH}/${kind}`, { method: "POST", body, headers: {} }),
  );
}

export async function getImportJob(id: string): Promise<ImportJob> {
  return importJobSchema.parse(await apiFetch(`${PATH}/jobs/${id}`));
}

export async function saveImportJob(id: string): Promise<ImportJob> {
  return importJobSchema.parse(await apiFetch(`${PATH}/jobs/${id}/save`, { method: "POST" }));
}
