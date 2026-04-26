'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { FileText, Building2, Wrench } from 'lucide-react';

// Dynamic imports prevent SSR issues with IndexedDB
const DispatchScreen = dynamic(() => import('@/components/dispatch-screen'), { ssr: false });
const ProjectsScreen = dynamic(() => import('@/components/projects-screen'), { ssr: false });
const HardwareScreen = dynamic(() => import('@/components/hardware-screen'), { ssr: false });

type Tab = 'dispatch' | 'projects' | 'hardware';

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('dispatch');

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'dispatch', label: 'Dispatch', icon: <FileText className="h-5 w-5" /> },
    { id: 'projects', label: 'Projects', icon: <Building2 className="h-5 w-5" /> },
    { id: 'hardware', label: 'Hardware', icon: <Wrench className="h-5 w-5" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#F5F5F5' }}>
      {/* Status Bar Spacer */}
      <div className="h-2" style={{ backgroundColor: '#1A237E' }} />

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto pb-24 px-4 pt-3">
        {activeTab === 'dispatch' && <DispatchScreen />}
        {activeTab === 'projects' && <ProjectsScreen />}
        {activeTab === 'hardware' && <HardwareScreen />}
      </main>

      {/* Bottom Tab Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t" style={{ backgroundColor: '#FFFFFF', borderColor: '#E0E0E0' }}>
        <div className="max-w-lg mx-auto flex">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="flex-1 flex flex-col items-center justify-center py-2.5 pt-3 transition-colors"
                style={{
                  color: isActive ? '#1A237E' : '#9E9E9E',
                }}
              >
                <div className="relative">
                  {tab.icon}
                  {isActive && (
                    <div
                      className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full"
                      style={{ backgroundColor: '#F57C00' }}
                    />
                  )}
                </div>
                <span className="text-[10px] mt-1 font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>
        <div className="h-[env(safe-area-inset-bottom)]" style={{ backgroundColor: '#FFFFFF' }} />
      </nav>
    </div>
  );
}
