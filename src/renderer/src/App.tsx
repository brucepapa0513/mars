import { useEffect, useMemo } from 'react';
import { useMarsStore } from '@renderer/stores/useMarsStore';
import { AboutUpdateDialog } from './components/AboutUpdateDialog';
import { CommandPalette } from './components/CommandPalette';
import { DeleteConfirmDialog } from './components/DeleteConfirmDialog';
import { DropOverlay } from './components/DropOverlay';
import { EditItemDialog } from './components/EditItemDialog';
import { ImportDialog } from './components/ImportDialog';
import { LibraryView } from './components/LibraryView';
import { Sidebar } from './components/Sidebar';
import { ToolRunnerView } from './components/ToolRunnerView';
import { TooltipProvider } from './components/ui/tooltip';

export function App() {
  const init = useMarsStore((s) => s.init);
  const items = useMarsStore((s) => s.items);
  const activeItemId = useMarsStore((s) => s.activeItemId);
  const sidebarCollapsed = useMarsStore((s) => s.sidebarCollapsed);

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    void init().then((fn) => {
      cleanup = fn;
    });
    return () => {
      cleanup?.();
    };
  }, [init]);

  const activeItem = useMemo(
    () => (activeItemId ? items.find((i) => i.id === activeItemId) ?? null : null),
    [items, activeItemId]
  );

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
        {!sidebarCollapsed && <Sidebar />}
        <main className="flex min-w-0 flex-1 overflow-hidden">
          {activeItem ? <ToolRunnerView item={activeItem} /> : <LibraryView />}
        </main>
      </div>

      <ImportDialog />
      <EditItemDialog />
      <DeleteConfirmDialog />
      <AboutUpdateDialog />
      <CommandPalette />
      <DropOverlay />
    </TooltipProvider>
  );
}

export default App;
