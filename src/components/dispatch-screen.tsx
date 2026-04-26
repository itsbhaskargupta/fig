'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import {
  getActiveProjects,
  getConfigurationsByProject,
  calculateDispatch,
  seedSampleData,
  type Project,
  type Configuration,
  type DispatchItem,
} from '@/lib/db';
import { generateDispatchPDF } from '@/lib/pdf-generator';
import { FileText, Loader2, Package, AlertCircle } from 'lucide-react';

export default function DispatchScreen() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<string>('');
  const [configs, setConfigs] = useState<Configuration[]>([]);
  const [selectedConfig, setSelectedConfig] = useState<string>('');
  const [batchQty, setBatchQty] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [dispatchItems, setDispatchItems] = useState<DispatchItem[]>([]);
  const [pdfGenerated, setPdfGenerated] = useState(false);

  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      await seedSampleData();
      const projs = await getActiveProjects();
      if (!cancelled) setProjects(projs);
      if (!cancelled) setInitialized(true);
    }
    if (!initialized) init();
    return () => { cancelled = true; };
  }, [initialized]);

  const handleProjectChange = async (projectId: string) => {
    setSelectedProject(projectId);
    setSelectedConfig('');
    setDispatchItems([]);
    setPdfGenerated(false);
    setError('');
    if (projectId) {
      const cfgs = await getConfigurationsByProject(projectId);
      setConfigs(cfgs);
    } else {
      setConfigs([]);
    }
  };

  const handleGenerate = async () => {
    setError('');
    if (!selectedProject) {
      setError('Please select a project.');
      return;
    }
    if (!selectedConfig) {
      setError('Please select a window type.');
      return;
    }
    if (!batchQty || parseFloat(batchQty) <= 0) {
      setError('Please enter a valid batch quantity.');
      return;
    }

    setLoading(true);
    try {
      const items = await calculateDispatch(selectedConfig, parseFloat(batchQty));
      if (items.length === 0) {
        setError('No hardware recipe found for this window type.');
        setLoading(false);
        return;
      }
      setDispatchItems(items);

      const project = projects.find(p => p.id === selectedProject);
      const config = configs.find(c => c.id === selectedConfig);
      const doc = generateDispatchPDF(
        project?.name || 'Unknown Project',
        config?.name || 'Unknown Configuration',
        parseFloat(batchQty),
        items
      );
      doc.save(`UPVC_Dispatch_${project?.name || 'Project'}_${new Date().toISOString().slice(0, 10)}.pdf`);
      setPdfGenerated(true);
    } catch (err) {
      setError('Failed to generate dispatch list. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <Card className="border-none shadow-lg">
        <CardHeader className="pb-3" style={{ backgroundColor: '#1A237E', borderTopLeftRadius: 'var(--radius)', borderTopRightRadius: 'var(--radius)' }}>
          <div className="text-center">
            <CardTitle className="text-white text-lg font-bold tracking-wide">FUTURE INTERIOR GROUP</CardTitle>
            <p className="text-blue-200 text-xs mt-1">UPVC Dispatch Multiplier Engine</p>
          </div>
        </CardHeader>
      </Card>

      {/* Input Form */}
      <Card className="shadow-md">
        <CardContent className="pt-5 pb-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-semibold" style={{ color: '#212121' }}>Select Project</label>
            <Select value={selectedProject} onValueChange={handleProjectChange}>
              <SelectTrigger className="w-full h-12 rounded-lg border-2" style={{ borderColor: '#e0e0e0' }}>
                <SelectValue placeholder="Choose a project..." />
              </SelectTrigger>
              <SelectContent>
                {projects.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold" style={{ color: '#212121' }}>Select Window Type</label>
            <Select value={selectedConfig} onValueChange={(val) => { setSelectedConfig(val); setPdfGenerated(false); setDispatchItems([]); }}>
              <SelectTrigger className="w-full h-12 rounded-lg border-2" style={{ borderColor: '#e0e0e0' }}>
                <SelectValue placeholder="Choose a window type..." />
              </SelectTrigger>
              <SelectContent>
                {configs.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-semibold" style={{ color: '#212121' }}>Batch Quantity</label>
            <Input
              type="number"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Enter number of windows..."
              value={batchQty}
              onChange={(e) => { setBatchQty(e.target.value); setPdfGenerated(false); setDispatchItems([]); }}
              className="w-full h-12 rounded-lg border-2 text-lg font-semibold"
              style={{ borderColor: '#e0e0e0' }}
              min="1"
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg" style={{ backgroundColor: '#FFEBEE' }}>
              <AlertCircle className="h-4 w-4" style={{ color: '#D32F2F' }} />
              <p className="text-sm" style={{ color: '#D32F2F' }}>{error}</p>
            </div>
          )}

          <Button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full h-14 rounded-xl text-base font-bold shadow-lg transition-all active:scale-[0.98]"
            style={{ backgroundColor: '#F57C00', color: 'white' }}
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                Generating...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                GENERATE UPVC DISPATCH LIST
              </span>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Results Preview */}
      {pdfGenerated && dispatchItems.length > 0 && (
        <Card className="shadow-md border-l-4" style={{ borderLeftColor: '#4CAF50' }}>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-3">
              <Package className="h-5 w-5" style={{ color: '#4CAF50' }} />
              <h3 className="font-bold text-sm" style={{ color: '#212121' }}>Dispatch Generated Successfully!</h3>
            </div>
            <p className="text-xs mb-3" style={{ color: '#757575' }}>PDF has been downloaded. Preview below:</p>
            <div className="rounded-lg overflow-hidden border" style={{ borderColor: '#e0e0e0' }}>
              <div className="text-xs font-bold p-2 text-white" style={{ backgroundColor: '#1A237E' }}>
                {dispatchItems.length} Items | Batch Qty: {batchQty}
              </div>
              <div className="divide-y" style={{ borderColor: '#e0e0e0' }}>
                {dispatchItems.map((item) => (
                  <div key={item.sno} className="flex justify-between items-center px-3 py-2.5" style={{ backgroundColor: item.sno % 2 === 0 ? '#FAFAFA' : '#FFFFFF' }}>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center" style={{ backgroundColor: '#E8EAF6', color: '#1A237E' }}>
                        {item.sno}
                      </span>
                      <span className="text-sm font-medium" style={{ color: '#212121' }}>{item.hardwareName}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-bold" style={{ color: '#F57C00' }}>{item.totalRequired}</span>
                      <span className="text-xs ml-1" style={{ color: '#757575' }}>{item.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
