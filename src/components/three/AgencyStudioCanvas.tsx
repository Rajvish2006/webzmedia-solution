import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Move3d } from 'lucide-react';
import { SafeImage } from '../SafeImage';
import {
  AgencyStudioController,
  StudioFinish,
  StudioViewMode,
} from './AgencyStudioScene';

interface AgencyStudioCanvasProps {
  fallbackImage: string;
}

const VIEW_MODES: Array<{ id: StudioViewMode; label: string }> = [
  { id: 'studio', label: 'Studio' },
  { id: 'exploded', label: 'Exploded' },
  { id: 'architecture', label: 'Architecture' },
];

const FINISH_SWATCHES: Array<{ id: StudioFinish; label: string; hex: string }> = [
  { id: 'sage', label: 'Sage Titanium', hex: '#D1E7D8' },
  { id: 'forest', label: 'Deep Forest', hex: '#0F3524' },
  { id: 'emerald', label: 'WhatsApp Emerald', hex: '#16A34A' },
];

export function AgencyStudioCanvas({ fallbackImage }: AgencyStudioCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<AgencyStudioController | null>(null);

  const [webglFailed, setWebglFailed] = useState(false);
  const [viewMode, setViewMode] = useState<StudioViewMode>('studio');
  const [finish, setFinish] = useState<StudioFinish>('sage');
  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    try {
      const controller = new AgencyStudioController(container, () => {
        setWebglFailed(true);
      });
      controllerRef.current = controller;
      return () => {
        controller.dispose();
        controllerRef.current = null;
      };
    } catch {
      setWebglFailed(true);
    }
  }, []);

  const handleModeChange = (mode: StudioViewMode) => {
    setViewMode(mode);
    controllerRef.current?.setViewMode(mode);
  };

  const handleFinishChange = (nextFinish: StudioFinish) => {
    setFinish(nextFinish);
    controllerRef.current?.setFinish(nextFinish);
  };

  if (webglFailed) {
    return (
      <div className="w-full h-full min-h-[360px] lg:min-h-[480px] rounded-2xl overflow-hidden border border-emerald-800/70 bg-[#061810]">
        <SafeImage
          src={fallbackImage}
          alt="Webz Media Solution digital marketing and web design studio"
          className="w-full h-full object-cover"
          fallbackTitle="Webz Media Solution Studio"
        />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[380px] lg:min-h-[490px] rounded-2xl overflow-hidden border border-emerald-800/70 bg-[#061810] select-none">
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        className="w-full h-full min-h-[380px] lg:min-h-[490px] cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D digital agency showcase — drag to rotate"
      />

      {/* Quiet top-left label */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-1.5 rounded-lg bg-[#092217]/95 border border-emerald-800/80 px-2.5 py-1.5 text-[11px] font-medium text-emerald-100">
        <Move3d className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
        <span>Drag to Orbit 3D Architecture</span>
      </div>

      {/* Collapsible Bottom Control Dock (solid rgba surface, no backdrop-filter over WebGL) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[94%]">
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-t-lg bg-[#092217]/95 border border-b-0 border-emerald-800/80 px-3 py-1 text-[11px] font-medium text-emerald-100 hover:text-[#ECFDF5] transition-colors cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show 3D Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="rounded-xl bg-[#092217]/95 border border-emerald-800/80 px-3 py-2 flex flex-wrap items-center justify-center gap-3 shadow-lg">
            {/* View Mode Selector */}
            <div className="flex items-center gap-1 rounded-lg bg-[#04110B] p-0.5 border border-emerald-900">
              {VIEW_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleModeChange(m.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === m.id
                      ? 'bg-[#16A34A] text-[#ECFDF5]'
                      : 'text-emerald-200 hover:text-[#ECFDF5]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="hidden sm:block w-px h-5 bg-emerald-800" aria-hidden="true" />

            {/* Finish Swatches */}
            <div className="flex items-center gap-2" role="group" aria-label="Chassis finish">
              {FINISH_SWATCHES.map((sw) => (
                <button
                  key={sw.id}
                  type="button"
                  onClick={() => handleFinishChange(sw.id)}
                  title={sw.label}
                  aria-label={`${sw.label} finish`}
                  className={`w-5 h-5 rounded-full border-2 transition-transform cursor-pointer ${
                    finish === sw.id
                      ? 'border-[#34D399] scale-110'
                      : 'border-emerald-600 hover:border-emerald-200'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
