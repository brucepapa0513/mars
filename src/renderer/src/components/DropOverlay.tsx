import { useEffect, useState } from 'react';
import { FileCode2 } from 'lucide-react';
import { useMarsStore } from '@renderer/stores/useMarsStore';

export function DropOverlay() {
  const openImportDialog = useMarsStore((s) => s.openImportDialog);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    let dragDepth = 0;

    const hasFiles = (e: DragEvent): boolean => {
      return Boolean(e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files'));
    };

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) {
        return;
      }
      e.preventDefault();
      dragDepth += 1;
      setDragging(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) {
        return;
      }
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'copy';
      }
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) {
        return;
      }
      e.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) {
        setDragging(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragDepth = 0;
      setDragging(false);

      const file = e.dataTransfer?.files?.[0];
      if (!file) {
        return;
      }
      const filePath = window.marsApi.utils.getPathForFile(file);
      if (filePath) {
        openImportDialog('file', filePath);
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);

    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [openImportDialog]);

  if (!dragging) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-primary/60 bg-card px-10 py-8 shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <FileCode2 className="h-6 w-6" />
        </div>
        <p className="mt-3 text-sm font-semibold">松开导入到 Mars</p>
        <p className="mt-1 text-xs text-muted-foreground">
          支持单个 .html 文件或包含 index.html 的前端文件夹
        </p>
      </div>
    </div>
  );
}
