'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { getAllHardware, addHardware, updateHardware, deleteHardware, isHardwareUsedInRecipe, seedSampleData, type HardwareMaster } from '@/lib/db';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, Wrench, Search, ShieldAlert } from 'lucide-react';

export default function HardwareScreen() {
  const [hardware, setHardware] = useState<HardwareMaster[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [editItem, setEditItem] = useState<HardwareMaster | null>(null);
  const [deleteItem, setDeleteItem] = useState<HardwareMaster | null>(null);
  const [formName, setFormName] = useState('');
  const [formUnit, setFormUnit] = useState('');
  const [isUsedInRecipe, setIsUsedInRecipe] = useState(false);

  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      await seedSampleData();
      const items = await getAllHardware();
      if (!cancelled) {
        setHardware(items.sort((a, b) => a.name.localeCompare(b.name)));
        setInitialized(true);
      }
    }
    if (!initialized) init();
    return () => { cancelled = true; };
  }, [initialized]);

  const filtered = hardware.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.unit.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const openAdd = () => {
    setFormName('');
    setFormUnit('');
    setEditItem(null);
    setShowAddDialog(true);
  };

  const openEdit = (item: HardwareMaster) => {
    setFormName(item.name);
    setFormUnit(item.unit);
    setEditItem(item);
    setShowAddDialog(true);
  };

  const openDelete = async (item: HardwareMaster) => {
    const used = await isHardwareUsedInRecipe(item.id);
    setIsUsedInRecipe(used);
    setDeleteItem(item);
  };

  const handleSave = async () => {
    if (!formName.trim() || !formUnit.trim()) {
      toast.error('Please fill in all fields');
      return;
    }
    if (editItem) {
      await updateHardware({ ...editItem, name: formName.trim(), unit: formUnit.trim() });
      toast.success('Hardware updated');
    } else {
      await addHardware({ name: formName.trim(), unit: formUnit.trim() });
      toast.success('Hardware added');
    }
    setShowAddDialog(false);
    setInitialized(false);
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    if (isUsedInRecipe) return; // Blocked
    const success = await deleteHardware(deleteItem.id);
    if (success) {
      toast.success('Hardware deleted');
    } else {
      toast.error('Cannot delete - used in active recipes');
    }
    setDeleteItem(null);
    setInitialized(false);
  };

  const unitPresets = ['Pcs', 'Meters', 'Boxes', 'Cartridge', 'Sets', 'Pairs', 'Kg', 'Rolls', 'Packets'];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold" style={{ color: '#1A237E' }}>
          <Wrench className="h-5 w-5 inline mr-2" />
          Hardware Master
        </h2>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-full h-9 w-9 p-0 shadow-md" style={{ backgroundColor: '#F57C00' }} onClick={openAdd}>
              <Plus className="h-4 w-4 text-white" />
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm mx-auto rounded-2xl">
            <DialogHeader>
              <DialogTitle>{editItem ? 'Edit Hardware' : 'Add Hardware'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold" style={{ color: '#212121' }}>Hardware Name</label>
                <Input
                  placeholder="e.g., Heavy-Duty Double Rollers"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold" style={{ color: '#212121' }}>Unit</label>
                <Input
                  placeholder="e.g., Pcs, Meters, Boxes"
                  value={formUnit}
                  onChange={(e) => setFormUnit(e.target.value)}
                  className="h-11"
                  list="unit-suggestions"
                />
                <datalist id="unit-suggestions">
                  {unitPresets.map(u => (
                    <option key={u} value={u} />
                  ))}
                </datalist>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {unitPresets.slice(0, 5).map(u => (
                    <button
                      key={u}
                      type="button"
                      className="text-xs px-2 py-1 rounded-full border transition-colors"
                      style={{ borderColor: '#E0E0E0', color: '#757575' }}
                      onClick={() => setFormUnit(u)}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <Button variant="outline" className="flex-1" onClick={() => setShowAddDialog(false)}>Cancel</Button>
                <Button className="flex-1" style={{ backgroundColor: '#F57C00' }} onClick={handleSave}>
                  {editItem ? 'Update' : 'Add'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" style={{ color: '#BDBDBD' }} />
        <Input
          placeholder="Search hardware..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 h-11 rounded-xl border-2"
          style={{ borderColor: '#E0E0E0' }}
        />
      </div>

      {/* Stats */}
      <div className="flex gap-2">
        <div className="flex-1 p-3 rounded-xl text-center" style={{ backgroundColor: '#E8EAF6' }}>
          <p className="text-xl font-bold" style={{ color: '#1A237E' }}>{hardware.length}</p>
          <p className="text-xs" style={{ color: '#757575' }}>Total Items</p>
        </div>
        <div className="flex-1 p-3 rounded-xl text-center" style={{ backgroundColor: '#FFF3E0' }}>
          <p className="text-xl font-bold" style={{ color: '#F57C00' }}>{filtered.length}</p>
          <p className="text-xs" style={{ color: '#757575' }}>Showing</p>
        </div>
      </div>

      {/* Hardware List */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <Card className="shadow-sm">
            <CardContent className="py-10 text-center">
              <Wrench className="h-12 w-12 mx-auto mb-3" style={{ color: '#BDBDBD' }} />
              <p className="text-sm" style={{ color: '#757575' }}>
                {searchQuery ? 'No matching items found.' : 'No hardware items yet.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          filtered.map(item => (
            <Card key={item.id} className="shadow-sm">
              <div className="flex items-center justify-between p-3.5">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: '#FFF3E0' }}>
                    <Wrench className="h-4 w-4" style={{ color: '#F57C00' }} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold truncate" style={{ color: '#212121' }}>{item.name}</h3>
                    <span className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: '#F5F5F5', color: '#757575' }}>{item.unit}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full" onClick={() => openEdit(item)}>
                    <Pencil className="h-3.5 w-3.5" style={{ color: '#1A237E' }} />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full" onClick={() => openDelete(item)}>
                    <Trash2 className="h-3.5 w-3.5" style={{ color: '#D32F2F' }} />
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Delete Alert */}
      <AlertDialog open={!!deleteItem} onOpenChange={() => setDeleteItem(null)}>
        <AlertDialogContent className="max-w-sm mx-auto rounded-2xl">
          <AlertDialogHeader>
            <div className="flex items-center gap-2">
              {isUsedInRecipe && <ShieldAlert className="h-5 w-5" style={{ color: '#D32F2F' }} />}
              <AlertDialogTitle>
                {isUsedInRecipe ? 'Cannot Delete' : 'Delete Hardware?'}
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription>
              {isUsedInRecipe
                ? `"${deleteItem?.name}" is currently used in active project recipes. Please remove it from all recipes before deleting.`
                : `Are you sure you want to delete "${deleteItem?.name}"? This action cannot be undone.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Close</AlertDialogCancel>
            {!isUsedInRecipe && (
              <AlertDialogAction onClick={handleDelete} className="bg-red-700 hover:bg-red-800">
                Delete
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
