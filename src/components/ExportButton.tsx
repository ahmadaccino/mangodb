import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { resultsToCsv, resultsToJson } from "@/lib/export";
import { Clipboard, Download, FileJson, FileSpreadsheet } from "lucide-react";

interface ExportButtonProps {
  data: unknown;
}

export function ExportButton({ data }: ExportButtonProps) {
  const isExportable = Array.isArray(data) && data.length > 0;

  if (!isExportable) return null;

  async function copyJson() {
    const json = resultsToJson(data);
    await navigator.clipboard.writeText(json);
  }

  async function copyCsv() {
    const csv = resultsToCsv(data);
    await navigator.clipboard.writeText(csv);
  }

  async function saveJson() {
    const json = resultsToJson(data);
    await window.ipcRenderer.exportSaveFile({
      defaultName: "export.json",
      content: json,
      fileType: "json",
    });
  }

  async function saveCsv() {
    const csv = resultsToCsv(data);
    await window.ipcRenderer.exportSaveFile({
      defaultName: "export.csv",
      content: csv,
      fileType: "csv",
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 gap-1.5 px-2 text-xs">
          <Download className="size-3.5" />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={copyJson}>
          <Clipboard className="size-3.5" />
          Copy JSON
        </DropdownMenuItem>
        <DropdownMenuItem onClick={copyCsv}>
          <Clipboard className="size-3.5" />
          Copy CSV
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={saveJson}>
          <FileJson className="size-3.5" />
          Save as JSON...
        </DropdownMenuItem>
        <DropdownMenuItem onClick={saveCsv}>
          <FileSpreadsheet className="size-3.5" />
          Save as CSV...
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
