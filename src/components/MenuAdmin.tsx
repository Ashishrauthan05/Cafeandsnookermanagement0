import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { supabase, type MenuRow } from '@/lib/supabase';
import { money } from '@/lib/utils';
import { confirmDialog, promptDialog } from '@/components/Dialog';

type Props = {
  menu: MenuRow[];
  onChanged: () => void;
};

const KNOWN_CATEGORIES = ['Food', 'Hot Drinks', 'Cold Drinks', 'Snacks'];

export function MenuAdmin({ menu, onChanged }: Props) {
  const grouped = useMemo(() => {
    const map: Record<string, MenuRow[]> = {};
    menu.forEach((m) => {
      (map[m.category] ??= []).push(m);
    });
    const known = KNOWN_CATEGORIES.filter((c) => map[c]);
    const extras = Object.keys(map)
      .filter((c) => !KNOWN_CATEGORIES.includes(c))
      .sort((a, b) => a.localeCompare(b));
    return [...known, ...extras].map((cat) => [cat, map[cat]] as [string, MenuRow[]]);
  }, [menu]);

  const handleEditPrice = async (row: MenuRow) => {
    const val = await promptDialog({
      title: `Edit price — ${row.name}`,
      message: 'Enter the new selling price in rupees.',
      defaultValue: String(row.price),
      confirmLabel: 'Save price',
      placeholder: '0.00',
    });
    if (val === null) return;
    const price = parseFloat(val);
    if (isNaN(price) || price < 0) {
      await confirmDialog({ title: 'Invalid price', message: 'Enter a valid number.', confirmLabel: 'OK', tone: 'danger' });
      return;
    }
    await supabase.from('menu').update({ price: Math.round(price * 100) / 100 }).eq('id', row.id);
    onChanged();
  };

  const handleEditName = async (row: MenuRow) => {
    const val = await promptDialog({
      title: 'Rename item',
      message: 'Enter the new item name.',
      defaultValue: row.name,
      confirmLabel: 'Save name',
      placeholder: 'Item name',
    });
    if (val === null || !val.trim()) return;
    await supabase.from('menu').update({ name: val.trim() }).eq('id', row.id);
    onChanged();
  };

  const handleAddToCategory = async (category: string) => {
    const name = await promptDialog({
      title: `Add to ${category}`,
      message: 'Item name:',
      placeholder: 'e.g. Veg burger',
      confirmLabel: 'Next',
    });
    if (!name) return;
    const priceStr = await promptDialog({
      title: 'Price',
      message: 'Selling price in rupees:',
      placeholder: '0.00',
      confirmLabel: 'Add item',
    });
    if (priceStr === null) return;
    const price = parseFloat(priceStr);
    if (isNaN(price) || price < 0) {
      await confirmDialog({ title: 'Invalid price', message: 'Enter a valid number.', confirmLabel: 'OK', tone: 'danger' });
      return;
    }
    const { error } = await supabase
      .from('menu')
      .insert({ name: name.trim(), category, price: Math.round(price * 100) / 100, active: true });
    if (error) {
      await confirmDialog({ title: 'Could not add item', message: error.message, confirmLabel: 'OK', tone: 'danger' });
      return;
    }
    onChanged();
  };

  const handleAddCategory = async () => {
    const category = await promptDialog({
      title: 'New category',
      message: 'Category name:',
      placeholder: 'e.g. Desserts',
      confirmLabel: 'Create',
    });
    if (!category) return;
    await handleAddToCategory(category.trim());
  };

  const handleDelete = async (row: MenuRow) => {
    const ok = await confirmDialog({
      title: `Delete ${row.name}?`,
      message: `This permanently removes "${row.name}" from the ${row.category} menu. This can't be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    await supabase.from('menu').delete().eq('id', row.id);
    onChanged();
  };

  const handleToggleActive = async (row: MenuRow) => {
    await supabase.from('menu').update({ active: !row.active }).eq('id', row.id);
    onChanged();
  };

  return (
    <div className="animate-fade-in space-y-5">
      <div className="glass rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-bold text-white">Menu & prices</h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Rename items, edit prices, add or delete items per category. Changes save instantly.
            </p>
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost" onClick={onChanged}>
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            <button className="btn-primary" onClick={handleAddCategory}>
              <Plus className="h-4 w-4" /> New category
            </button>
          </div>
        </div>

        {grouped.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500">
            No menu items yet. Click "New category" to get started.
          </div>
        ) : (
          <div className="space-y-6">
            {grouped.map(([cat, items]) => (
              <div key={cat}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-jade-400">{cat}</span>
                    <span className="chip bg-white/[0.06] text-slate-400">{items.length}</span>
                  </div>
                  <button
                    className="btn-ghost !px-2.5 !py-1.5 !text-xs"
                    onClick={() => handleAddToCategory(cat)}
                    title={`Add item to ${cat}`}
                  >
                    <Plus className="h-3.5 w-3.5" /> Add item
                  </button>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {items.map((m) => (
                    <div
                      key={m.id}
                      className={`group flex items-center justify-between rounded-xl bg-ink-800/60 border px-4 py-3 transition hover:border-white/10 ${
                        m.active ? 'border-white/[0.04]' : 'border-ember-500/20 opacity-70'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-white truncate">{m.name}</div>
                        <div className="text-sm font-semibold text-jade-300 tabular">{money(Number(m.price))}</div>
                      </div>
                      <div className="flex items-center gap-1.5 opacity-60 transition group-hover:opacity-100">
                        <button className="btn-ghost !px-2.5 !py-2" onClick={() => handleEditName(m)} title="Rename item">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          className={`btn !px-2.5 !py-2 text-xs ${m.active ? 'bg-ink-700 text-slate-300' : 'bg-ember-500/20 text-ember-400'}`}
                          onClick={() => handleToggleActive(m)}
                          title={m.active ? 'Active — click to hide' : 'Hidden — click to show'}
                        >
                          {m.active ? 'On' : 'Off'}
                        </button>
                        <button
                          className="btn !px-2.5 !py-2 bg-ink-700 text-slate-400 hover:bg-ember-500/20 hover:text-ember-400"
                          onClick={() => handleDelete(m)}
                          title="Delete item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
