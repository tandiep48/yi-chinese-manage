// app/manage/import/page.tsx
// Bulk import of vocabulary, lessons, grammar rules, grammar contexts and translations.

import { TopBar } from "@/components/layout/TopBar";
import { BulkImport } from "@/components/page/bulk_import/BulkImport";

export default function BulkImportPage() {
  return (
    <div className="flex flex-1 flex-col overflow-auto">
      <TopBar title="Bulk Import" subtitle="Add or update content from a spreadsheet" />
      <BulkImport />
    </div>
  );
}
