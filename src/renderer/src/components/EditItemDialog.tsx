import { useEffect, useState } from 'react';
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
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';

export function EditItemDialog() {
  const editingItem = useMarsStore((s) => s.editingItem);
  const setEditingItem = useMarsStore((s) => s.setEditingItem);
  const updateItem = useMarsStore((s) => s.updateItem);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingItem) {
      setTitle(editingItem.title);
      setDescription(editingItem.description);
      setIcon(editingItem.icon);
      setTagsRaw(editingItem.tags.join(', '));
    }
  }, [editingItem]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) {
      return;
    }
    setSaving(true);
    try {
      const tags = tagsRaw
        .split(/[,，\s]+/)
        .map((t) => t.trim())
        .filter(Boolean);
      await updateItem(editingItem.id, {
        title: title.trim() || editingItem.title,
        description,
        icon: icon.trim() || editingItem.icon,
        tags
      });
      setEditingItem(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={Boolean(editingItem)} onOpenChange={(next) => !next && setEditingItem(null)}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>编辑工具信息</DialogTitle>
          <DialogDescription>修改工具显示名称、图标、简介和分类标签。</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-[auto_1fr] gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium">图标</label>
              <Input
                value={icon}
                onChange={(e) => setIcon(e.target.value)}
                className="w-12 text-center text-base"
                maxLength={4}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium">名称</label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">简介</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[72px]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">标签（逗号或空格分隔）</label>
            <Input value={tagsRaw} onChange={(e) => setTagsRaw(e.target.value)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditingItem(null)}>
              取消
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? '保存中...' : '保存修改'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
