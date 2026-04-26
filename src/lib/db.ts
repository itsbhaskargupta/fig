import { openDB, DBSchema, IDBPDatabase } from 'idb';

interface HardwareMaster {
  id: string;
  name: string;
  unit: string;
}

interface Project {
  id: string;
  name: string;
  status: string;
  created_at: string;
}

interface Configuration {
  id: string;
  project_id: string;
  name: string;
}

interface RecipeItem {
  id: string;
  config_id: string;
  hardware_id: string;
  base_qty: number;
}

interface FIGDB extends DBSchema {
  hardware_master: {
    key: string;
    value: HardwareMaster;
  };
  projects: {
    key: string;
    value: Project;
  };
  configurations: {
    key: string;
    value: Configuration;
    indexes: { 'by-project': string };
  };
  recipe_items: {
    key: string;
    value: RecipeItem;
    indexes: { 'by-config': string; 'by-hardware': string };
  };
}

let dbPromise: Promise<IDBPDatabase<FIGDB>> | null = null;
let dbFailed = false;

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function getDB() {
  if (!isBrowser()) throw new Error('IndexedDB not available');
  if (dbFailed) throw new Error('Database failed to initialize');
  if (!dbPromise) {
    dbPromise = openDB<FIGDB>('fig-upvc-dispatch', 1, {
      upgrade(db) {
        // Hardware Master table
        if (!db.objectStoreNames.contains('hardware_master')) {
          db.createObjectStore('hardware_master', { keyPath: 'id' });
        }
        // Projects table
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
        // Configurations table with project index
        if (!db.objectStoreNames.contains('configurations')) {
          const configStore = db.createObjectStore('configurations', { keyPath: 'id' });
          configStore.createIndex('by-project', 'project_id');
        }
        // Recipe Items table with config and hardware indexes
        if (!db.objectStoreNames.contains('recipe_items')) {
          const recipeStore = db.createObjectStore('recipe_items', { keyPath: 'id' });
          recipeStore.createIndex('by-config', 'config_id');
          recipeStore.createIndex('by-hardware', 'hardware_id');
        }
      },
    });
  }
  return dbPromise;
}

// ==================== HARDWARE MASTER ====================

export async function getAllHardware(): Promise<HardwareMaster[]> {
  const db = await getDB();
  return db.getAll('hardware_master');
}

export async function addHardware(item: Omit<HardwareMaster, 'id'>): Promise<string> {
  const db = await getDB();
  const id = crypto.randomUUID();
  await db.put('hardware_master', { ...item, id });
  return id;
}

export async function updateHardware(item: HardwareMaster): Promise<void> {
  const db = await getDB();
  await db.put('hardware_master', item);
}

export async function deleteHardware(id: string): Promise<boolean> {
  const db = await getDB();
  // Check if used in any recipe
  const recipes = await db.getAllFromIndex('recipe_items', 'by-hardware', id);
  if (recipes.length > 0) {
    return false; // Cannot delete - used in recipes
  }
  await db.delete('hardware_master', id);
  return true;
}

export async function isHardwareUsedInRecipe(hardwareId: string): Promise<boolean> {
  const db = await getDB();
  const recipes = await db.getAllFromIndex('recipe_items', 'by-hardware', hardwareId);
  return recipes.length > 0;
}

// ==================== PROJECTS ====================

export async function getAllProjects(): Promise<Project[]> {
  const db = await getDB();
  return db.getAll('projects');
}

export async function getActiveProjects(): Promise<Project[]> {
  const db = await getDB();
  const all = await db.getAll('projects');
  return all.filter(p => p.status === 'Active');
}

export async function addProject(name: string): Promise<string> {
  const db = await getDB();
  const id = crypto.randomUUID();
  await db.put('projects', {
    id,
    name,
    status: 'Active',
    created_at: new Date().toISOString(),
  });
  return id;
}

export async function updateProject(project: Project): Promise<void> {
  const db = await getDB();
  await db.put('projects', project);
}

export async function deleteProject(id: string): Promise<void> {
  const db = await getDB();

  // Step 1: Get all configurations for this project
  const allConfigs = await db.getAllFromIndex('configurations', 'by-project', id);

  // Step 2: Delete all recipe items for each configuration
  for (const config of allConfigs) {
    const items = await db.getAllFromIndex('recipe_items', 'by-config', config.id);
    const rtx = db.transaction('recipe_items', 'readwrite');
    for (const item of items) {
      await rtx.store.delete(item.id);
    }
    await rtx.done;
  }

  // Step 3: Delete all configurations
  const ctx = db.transaction('configurations', 'readwrite');
  for (const config of allConfigs) {
    await ctx.store.delete(config.id);
  }
  await ctx.done;

  // Step 4: Delete the project itself
  await db.delete('projects', id);
}

// ==================== CONFIGURATIONS ====================

export async function getConfigurationsByProject(projectId: string): Promise<Configuration[]> {
  const db = await getDB();
  return db.getAllFromIndex('configurations', 'by-project', projectId);
}

export async function addConfiguration(projectId: string, name: string): Promise<string> {
  const db = await getDB();
  const id = crypto.randomUUID();
  await db.put('configurations', { id, project_id: projectId, name });
  return id;
}

export async function updateConfiguration(config: Configuration): Promise<void> {
  const db = await getDB();
  await db.put('configurations', config);
}

export async function deleteConfiguration(id: string): Promise<void> {
  const db = await getDB();
  // Delete all recipe items first
  const items = await db.getAllFromIndex('recipe_items', 'by-config', id);
  const tx = db.transaction('recipe_items', 'readwrite');
  for (const item of items) {
    await tx.store.delete(item.id);
  }
  await tx.done;
  await db.delete('configurations', id);
}

// ==================== RECIPE ITEMS ====================

export async function getRecipeItemsByConfig(configId: string): Promise<RecipeItem[]> {
  const db = await getDB();
  return db.getAllFromIndex('recipe_items', 'by-config', configId);
}

export async function addRecipeItem(configId: string, hardwareId: string, baseQty: number): Promise<string> {
  const db = await getDB();
  const id = crypto.randomUUID();
  await db.put('recipe_items', {
    id,
    config_id: configId,
    hardware_id: hardwareId,
    base_qty: baseQty,
  });
  return id;
}

export async function updateRecipeItem(item: RecipeItem): Promise<void> {
  const db = await getDB();
  await db.put('recipe_items', item);
}

export async function deleteRecipeItem(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('recipe_items', id);
}

// ==================== DISPATCH CALCULATION ====================

export interface DispatchItem {
  sno: number;
  hardwareName: string;
  baseQty: number;
  totalRequired: number;
  unit: string;
}

export async function calculateDispatch(configId: string, batchQty: number): Promise<DispatchItem[]> {
  const db = await getDB();
  const recipeItems = await db.getAllFromIndex('recipe_items', 'by-config', configId);
  
  const dispatchItems: DispatchItem[] = [];
  for (let i = 0; i < recipeItems.length; i++) {
    const item = recipeItems[i];
    const hardware = await db.get('hardware_master', item.hardware_id);
    if (hardware) {
      dispatchItems.push({
        sno: i + 1,
        hardwareName: hardware.name,
        baseQty: item.base_qty,
        totalRequired: item.base_qty * batchQty,
        unit: hardware.unit,
      });
    }
  }
  
  // Sort by name
  dispatchItems.sort((a, b) => a.hardwareName.localeCompare(b.hardwareName));
  // Re-assign serial numbers after sorting
  dispatchItems.forEach((item, index) => {
    item.sno = index + 1;
  });
  
  return dispatchItems;
}

// ==================== SEED DATA ====================

export async function seedSampleData(): Promise<void> {
  if (!isBrowser()) return;
  try {
    const db = await getDB();
    const existingHardware = await db.getAll('hardware_master');
    if (existingHardware.length > 0) return; // Already seeded
  
  // Sample hardware items
  const hardwareItems = [
    { name: 'Heavy-Duty Double Rollers', unit: 'Pcs' },
    { name: 'Single Roller', unit: 'Pcs' },
    { name: 'Tandem Roller', unit: 'Pcs' },
    { name: 'Sliding Handle', unit: 'Pcs' },
    { name: 'Cockspur Handle', unit: 'Pcs' },
    { name: 'ESP Lock', unit: 'Pcs' },
    { name: 'Multi-Point Lock', unit: 'Pcs' },
    { name: 'Dummy Handle', unit: 'Pcs' },
    { name: 'Shoot Bolt', unit: 'Pcs' },
    { name: 'Weather Strip (D-Section)', unit: 'Meters' },
    { name: 'Co-extruded Gasket', unit: 'Meters' },
    { name: 'Silicon Sealant', unit: 'Cartridge' },
    { name: 'Self-Tapping Screw 4mm', unit: 'Boxes' },
    { name: 'Glass Setting Block', unit: 'Pcs' },
    { name: 'Tilt & Turn Handle', unit: 'Pcs' },
    { name: 'Friction Stay Hinge', unit: 'Pcs' },
    { name: 'Espagnolette Bolt', unit: 'Pcs' },
    { name: 'Aluminium Reinforcement', unit: 'Meters' },
    { name: 'Steel Reinforcement', unit: 'Meters' },
    { name: 'Corner Cleat', unit: 'Pcs' },
    { name: 'Interlock Profile', unit: 'Pcs' },
    { name: 'Sash Spacer', unit: 'Pcs' },
    { name: 'Glazing Bead', unit: 'Meters' },
    { name: 'Clip-on Drainage', unit: 'Pcs' },
  ];
  
  const tx = db.transaction('hardware_master', 'readwrite');
  for (const item of hardwareItems) {
    const id = crypto.randomUUID();
    await tx.store.put({ id, name: item.name, unit: item.unit });
  }
  await tx.done;
  
  // Sample project
  const projectId = crypto.randomUUID();
  await db.put('projects', {
    id: projectId,
    name: 'Varanasi Heights',
    status: 'Active',
    created_at: new Date().toISOString(),
  });
  
  // Sample configurations
  const sliderId = crypto.randomUUID();
  const casementId = crypto.randomUUID();
  
  await db.put('configurations', { id: sliderId, project_id: projectId, name: 'UPVC 3-Track Slider' });
  await db.put('configurations', { id: casementId, project_id: projectId, name: 'UPVC Casement Window' });
  
  // Sample recipe for 3-Track Slider
  const allHardware = await db.getAll('hardware_master');
  const sliderRecipe = [
    { hw: 'Heavy-Duty Double Rollers', qty: 2 },
    { hw: 'Single Roller', qty: 4 },
    { hw: 'Sliding Handle', qty: 2 },
    { hw: 'Weather Strip (D-Section)', qty: 6.5 },
    { hw: 'Co-extruded Gasket', qty: 8 },
    { hw: 'Silicon Sealant', qty: 1 },
    { hw: 'Self-Tapping Screw 4mm', qty: 0.5 },
    { hw: 'Glass Setting Block', qty: 4 },
    { hw: 'Aluminium Reinforcement', qty: 5.2 },
  ];
  
  const tx2 = db.transaction('recipe_items', 'readwrite');
  for (const recipe of sliderRecipe) {
    const hw = allHardware.find(h => h.name === recipe.hw);
    if (hw) {
      await tx2.store.put({
        id: crypto.randomUUID(),
        config_id: sliderId,
        hardware_id: hw.id,
        base_qty: recipe.qty,
      });
    }
  }
  await tx2.done;
  
  // Sample recipe for Casement
  const casementRecipe = [
    { hw: 'Friction Stay Hinge', qty: 2 },
    { hw: 'ESP Lock', qty: 2 },
    { hw: 'Cockspur Handle', qty: 2 },
    { hw: 'Shoot Bolt', qty: 2 },
    { hw: 'Weather Strip (D-Section)', qty: 5 },
    { hw: 'Co-extruded Gasket', qty: 6 },
    { hw: 'Silicon Sealant', qty: 1 },
    { hw: 'Self-Tapping Screw 4mm', qty: 0.5 },
    { hw: 'Steel Reinforcement', qty: 4 },
    { hw: 'Glazing Bead', qty: 5 },
  ];
  
  const tx3 = db.transaction('recipe_items', 'readwrite');
  for (const recipe of casementRecipe) {
    const hw = allHardware.find(h => h.name === recipe.hw);
    if (hw) {
      await tx3.store.put({
        id: crypto.randomUUID(),
        config_id: casementId,
        hardware_id: hw.id,
        base_qty: recipe.qty,
      });
    }
  }
  await tx3.done;
  } catch (err) {
    console.error('Error seeding data:', err);
    dbFailed = true;
    dbPromise = null;
  }
}
