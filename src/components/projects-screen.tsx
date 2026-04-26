'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
import {
  getAllProjects,
  addProject,
  deleteProject,
  getConfigurationsByProject,
  addConfiguration,
  deleteConfiguration,
  getRecipeItemsByConfig,
  addRecipeItem,
  deleteRecipeItem,
  getAllHardware,
  seedSampleData,
  type Project,
  type Configuration,
  type RecipeItem,
  type HardwareMaster,
} from '@/lib/db';
import { toast } from 'sonner';
import {
  Plus,
  Trash2,
  ChevronRight,
  ChevronDown,
  Building2,
  Settings,
  Wrench,
  X,
} from 'lucide-react';

export default function ProjectsScreen() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const [expandedConfig, setExpandedConfig] = useState<string | null>(null);
  const [showAddProject, setShowAddProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [showAddConfig, setShowAddConfig] = useState<string | null>(null);
  const [newConfigName, setNewConfigName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'project' | 'config'; item: Project | Configuration } | null>(null);
  const [recipeData, setRecipeData] = useState<Record<string, RecipeItem[]>>({});
  const [hardwareList, setHardwareList] = useState<HardwareMaster[]>([]);
  const [addRecipeConfig, setAddRecipeConfig] = useState<string | null>(null);
  const [configVersion, setConfigVersion] = useState(0);
  const [newRecipeHardware, setNewRecipeHardware] = useState('');
  const [newRecipeQty, setNewRecipeQty] = useState('');

  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      await seedSampleData();
      const projs = await getAllProjects();
      const hw = await getAllHardware();
      if (!cancelled) {
        setProjects(projs);
        setHardwareList(hw);
        setInitialized(true);
        setConfigVersion(v => v + 1);
      }
    }
    if (!initialized) init();
    return () => { cancelled = true; };
  }, [initialized]);

  const loadRecipes = async (configId: string) => {
    if (recipeData[configId]) return;
    const items = await getRecipeItemsByConfig(configId);
    setRecipeData(prev => ({ ...prev, [configId]: items }));
  };

  const handleAddProject = async () => {
    if (!newProjectName.trim()) return;
    await addProject(newProjectName.trim());
    setNewProjectName('');
    setShowAddProject(false);
    toast.success('Project created successfully');
    setInitialized(false); // Trigger reload
  };

  const handleDeleteProject = async () => {
    if (!deleteTarget || deleteTarget.type !== 'project') return;
    await deleteProject(deleteTarget.item.id);
    setDeleteTarget(null);
    toast.success('Project deleted');
    setInitialized(false);
  };

  const handleAddConfig = async (projectId: string) => {
    if (!newConfigName.trim() || !showAddConfig) return;
    await addConfiguration(projectId, newConfigName.trim());
    setNewConfigName('');
    setShowAddConfig(null);
    setConfigVersion(v => v + 1);
    toast.success('Configuration added');
  };

  const handleDeleteConfig = async () => {
    if (!deleteTarget || deleteTarget.type !== 'config') return;
    await deleteConfiguration(deleteTarget.item.id);
    setDeleteTarget(null);
    setConfigVersion(v => v + 1);
    toast.success('Configuration deleted');
  };

  const handleAddRecipeItem = async (configId: string) => {
    if (!newRecipeHardware || !newRecipeQty) return;
    await addRecipeItem(configId, newRecipeHardware, parseFloat(newRecipeQty));
    setNewRecipeHardware('');
    setNewRecipeQty('');
    setAddRecipeConfig(null);
    setRecipeData(prev => {
      const copy = { ...prev };
      delete copy[configId];
      return copy;
    });
    toast.success('Hardware added to recipe');
  };

  const handleDeleteRecipeItem = async (itemId: string, configId: string) => {
    await deleteRecipeItem(itemId);
    setRecipeData(prev => {
      const copy = { ...prev };
      delete copy[configId];
      return copy;
    });
    toast.success('Hardware removed from recipe');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold" style={{ color: '#1A237E' }}>
          <Building2 className="h-5 w-5 inline mr-2" />
          Projects
        </h2>
        <Dialog open={showAddProject} onOpenChange={setShowAddProject}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-full h-9 w-9 p-0 shadow-md" style={{ backgroundColor: '#F57C00' }}>
              <Plus className="h-4 w-4 text-white" />
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-sm mx-auto rounded-2xl">
            <DialogHeader>
              <DialogTitle>New Project</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <Input
                placeholder="Enter project name..."
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                className="h-11"
                onKeyDown={(e) => e.key === 'Enter' && handleAddProject()}
              />
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setShowAddProject(false)}>Cancel</Button>
                <Button className="flex-1" style={{ backgroundColor: '#F57C00' }} onClick={handleAddProject}>Create</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Project List */}
      {projects.length === 0 ? (
        <Card className="shadow-sm">
          <CardContent className="py-10 text-center">
            <Building2 className="h-12 w-12 mx-auto mb-3" style={{ color: '#BDBDBD' }} />
            <p className="text-sm" style={{ color: '#757575' }}>No projects yet. Tap + to create one.</p>
          </CardContent>
        </Card>
      ) : (
        projects.map(project => (
          <Card key={project.id} className="shadow-sm overflow-hidden">
            {/* Project Header */}
            <div
              className="flex items-center justify-between p-4 cursor-pointer active:bg-gray-50 transition-colors"
              onClick={() => {
                const newExpanded = expandedProject === project.id ? null : project.id;
                setExpandedProject(newExpanded);
                if (newExpanded) {
                  // Load configs
                }
              }}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: '#E8EAF6' }}>
                  <Building2 className="h-5 w-5" style={{ color: '#1A237E' }} />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm truncate" style={{ color: '#212121' }}>{project.name}</h3>
                  <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: project.status === 'Active' ? '#E8F5E9' : '#FFF3E0', color: project.status === 'Active' ? '#2E7D32' : '#F57C00' }}>
                    {project.status}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 rounded-full"
                  style={{ color: '#D32F2F' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget({ type: 'project', item: project });
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                {expandedProject === project.id ? (
                  <ChevronDown className="h-4 w-4" style={{ color: '#757575' }} />
                ) : (
                  <ChevronRight className="h-4 w-4" style={{ color: '#757575' }} />
                )}
              </div>
            </div>

            {/* Configurations */}
            {expandedProject === project.id && (
              <ProjectConfigs
                key={configVersion}
                projectId={project.id}
                onDeleteConfig={(config) => setDeleteTarget({ type: 'config', item: config })}
                onAddConfig={() => setShowAddConfig(project.id)}
                showAddConfig={showAddConfig === project.id}
                newConfigName={newConfigName}
                setNewConfigName={setNewConfigName}
                handleAddConfig={() => handleAddConfig(project.id)}
                setShowAddConfig={(v) => setShowAddConfig(v ? project.id : null)}
                recipeData={recipeData}
                hardwareList={hardwareList}
                loadRecipes={loadRecipes}
                expandedConfig={expandedConfig}
                setExpandedConfig={setExpandedConfig}
                addRecipeConfig={addRecipeConfig}
                setAddRecipeConfig={setAddRecipeConfig}
                newRecipeHardware={newRecipeHardware}
                setNewRecipeHardware={setNewRecipeHardware}
                newRecipeQty={newRecipeQty}
                setNewRecipeQty={setNewRecipeQty}
                handleAddRecipeItem={handleAddRecipeItem}
                handleDeleteRecipeItem={handleDeleteRecipeItem}
              />
            )}
          </Card>
        ))
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent className="max-w-sm mx-auto rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteTarget?.type === 'project' ? 'Project' : 'Configuration'}?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.type === 'project'
                ? `This will permanently delete "${deleteTarget.item.name}" and all its configurations and recipes. This action cannot be undone.`
                : deleteTarget
                  ? `This will permanently delete "${deleteTarget.item.name}" and all its recipe items. This action cannot be undone.`
                  : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteTarget?.type === 'project' ? handleDeleteProject : handleDeleteConfig} style={{ backgroundColor: '#D32F2F' }}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// Sub-component for configurations
function ProjectConfigs({
  projectId,
  onDeleteConfig,
  onAddConfig,
  showAddConfig,
  newConfigName,
  setNewConfigName,
  handleAddConfig,
  setShowAddConfig,
  recipeData,
  hardwareList,
  loadRecipes,
  expandedConfig,
  setExpandedConfig,
  addRecipeConfig,
  setAddRecipeConfig,
  newRecipeHardware,
  setNewRecipeHardware,
  newRecipeQty,
  setNewRecipeQty,
  handleAddRecipeItem,
  handleDeleteRecipeItem,
}: {
  projectId: string;
  onDeleteConfig: (config: Configuration) => void;
  onAddConfig: () => void;
  showAddConfig: boolean;
  newConfigName: string;
  setNewConfigName: (v: string) => void;
  handleAddConfig: () => void;
  setShowAddConfig: (v: boolean) => void;
  recipeData: Record<string, RecipeItem[]>;
  hardwareList: HardwareMaster[];
  loadRecipes: (configId: string) => void;
  expandedConfig: string | null;
  setExpandedConfig: (v: string | null) => void;
  addRecipeConfig: string | null;
  setAddRecipeConfig: (v: string | null) => void;
  newRecipeHardware: string;
  setNewRecipeHardware: (v: string) => void;
  newRecipeQty: string;
  setNewRecipeQty: (v: string) => void;
  handleAddRecipeItem: (configId: string) => void;
  handleDeleteRecipeItem: (itemId: string, configId: string) => void;
}) {
  const [configs, setConfigs] = useState<Configuration[]>([]);

  useEffect(() => {
    getConfigurationsByProject(projectId).then(setConfigs);
  }, [projectId]);

  return (
    <div className="border-t" style={{ borderColor: '#EEEEEE' }}>
      <div className="px-4 py-2 flex justify-between items-center" style={{ backgroundColor: '#FAFAFA' }}>
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#757575' }}>Configurations ({configs.length})</span>
        <Button variant="ghost" size="sm" className="h-7 text-xs" style={{ color: '#F57C00' }} onClick={onAddConfig}>
          <Plus className="h-3 w-3 mr-1" /> Add
        </Button>
      </div>

      {showAddConfig && (
        <div className="px-4 py-2 flex gap-2 border-t" style={{ borderColor: '#EEEEEE' }}>
          <Input
            placeholder="Window type name..."
            value={newConfigName}
            onChange={(e) => setNewConfigName(e.target.value)}
            className="h-9 text-sm"
            onKeyDown={(e) => e.key === 'Enter' && handleAddConfig()}
          />
          <Button size="sm" className="h-9 px-3" style={{ backgroundColor: '#F57C00' }} onClick={handleAddConfig}>Add</Button>
          <Button size="sm" variant="ghost" className="h-9 px-2" onClick={() => setShowAddConfig(false)}><X className="h-4 w-4" /></Button>
        </div>
      )}

      {configs.length === 0 ? (
        <p className="text-xs text-center py-4" style={{ color: '#BDBDBD' }}>No configurations yet</p>
      ) : (
        configs.map(config => {
          const isExpanded = expandedConfig === config.id;
          const recipes = recipeData[config.id] || [];

          if (isExpanded && !recipeData[config.id]) {
            loadRecipes(config.id);
          }

          return (
            <div key={config.id}>
              <div
                className="flex items-center justify-between px-4 py-3 cursor-pointer active:bg-gray-50 transition-colors border-t"
                style={{ borderColor: '#EEEEEE' }}
                onClick={() => {
                  setExpandedConfig(isExpanded ? null : config.id);
                  if (!isExpanded) loadRecipes(config.id);
                }}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Settings className="h-4 w-4" style={{ color: '#757575' }} />
                  <span className="text-sm truncate" style={{ color: '#212121' }}>{config.name}</span>
                  <span className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: '#FFF3E0', color: '#F57C00' }}>
                    {recipes.length} items
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 rounded-full"
                    style={{ color: '#D32F2F' }}
                    onClick={(e) => { e.stopPropagation(); onDeleteConfig(config); }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                  {isExpanded ? <ChevronDown className="h-4 w-4" style={{ color: '#BDBDBD' }} /> : <ChevronRight className="h-4 w-4" style={{ color: '#BDBDBD' }} />}
                </div>
              </div>

              {/* Recipe Items */}
              {isExpanded && (
                <div className="border-t px-4 py-2 space-y-2" style={{ borderColor: '#EEEEEE', backgroundColor: '#FAFAFA' }}>
                  {recipes.map(recipe => {
                    const hw = hardwareList.find(h => h.id === recipe.hardware_id);
                    return (
                      <div key={recipe.id} className="flex items-center justify-between py-2 px-3 rounded-lg" style={{ backgroundColor: '#FFFFFF' }}>
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <Wrench className="h-3.5 w-3.5 flex-shrink-0" style={{ color: '#F57C00' }} />
                          <span className="text-xs truncate" style={{ color: '#212121' }}>{hw?.name || 'Unknown'}</span>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-xs font-bold" style={{ color: '#1A237E' }}>{recipe.base_qty} {hw?.unit}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0 rounded-full"
                            style={{ color: '#D32F2F' }}
                            onClick={() => handleDeleteRecipeItem(recipe.id, config.id)}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Add Recipe Item */}
                  {addRecipeConfig === config.id ? (
                    <div className="space-y-2 pt-1">
                      <Select value={newRecipeHardware} onValueChange={setNewRecipeHardware}>
                        <SelectTrigger className="h-9 text-xs">
                          <SelectValue placeholder="Select hardware..." />
                        </SelectTrigger>
                        <SelectContent>
                          {hardwareList.map(hw => (
                            <SelectItem key={hw.id} value={hw.id}>{hw.name} ({hw.unit})</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          inputMode="decimal"
                          placeholder="Qty"
                          value={newRecipeQty}
                          onChange={(e) => setNewRecipeQty(e.target.value)}
                          className="h-9 text-xs"
                        />
                        <Button size="sm" className="h-9 text-xs" style={{ backgroundColor: '#F57C00' }} onClick={() => handleAddRecipeItem(config.id)}>Add</Button>
                        <Button size="sm" variant="ghost" className="h-9 px-2" onClick={() => setAddRecipeConfig(null)}><X className="h-3 w-3" /></Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full h-8 text-xs border border-dashed rounded-lg"
                      style={{ borderColor: '#BDBDBD', color: '#757575' }}
                      onClick={() => setAddRecipeConfig(config.id)}
                    >
                      <Plus className="h-3 w-3 mr-1" /> Add Hardware
                    </Button>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
