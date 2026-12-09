import { useState } from 'react';
import { useMarsStore } from '@renderer/stores/useMarsStore';
import { Button } from './ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from './ui/dialog';

export function DeleteConfirmDialog() {
  const deletingItem = useMarsStore((s) => s.deletingItem);
  const setDeletingItem = useMarsStore((s) => s.setDeletingItem);
  const deleteItem = useMarsStore((s) => s.deleteItem);
  const [deleting, setDeleting] = useState(false);

  if (!deletingItem) {
    return null;
  }

  const isLinked = deletingItem.storageMode === 'linked';

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await deleteItem(deletingItem.id);
      setDeletingItem(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Dialog open={Boolean(deletingItem)} onOpenChange={(next) => !next && setDeletingItem(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>确认移除「{deletingItem.title}」？</DialogTitle>
          <DialogDescription>
            {isLinked
              ? '此工具为「软链监听」模式：本次操作仅从 Mars 中移除索引，不会删除你磁盘上的原文件或文件夹。'
              : '此工具为「本地托管」模式：确认后将同时删除 Mars 托管目录中保存的副本文件，且不可恢复。'}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => setDeletingItem(null)}>
            取消
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleting}
            onClick={() => void handleConfirm()}
          >
            {deleting ? '移除中...' : isLinked ? '移除索引' : '确认删除'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
