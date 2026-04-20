import React, { useRef } from "react";
import SignatureCanvas from "react-signature-canvas";
import { Trash2, CheckCircle2 } from "lucide-react";
import { cn } from "../lib/utils";

interface SignaturePadProps {
  label: string;
  onSave: (dataUrl: string) => void;
  onClear: () => void;
  value?: string;
  readOnly?: boolean;
}

export default function SignaturePad({ label, onSave, onClear, value, readOnly }: SignaturePadProps) {
  const sigCanvas = useRef<SignatureCanvas | null>(null);

  const clear = () => {
    sigCanvas.current?.clear();
    onClear();
  };

  const save = () => {
    if (sigCanvas.current?.isEmpty()) return;
    const dataUrl = sigCanvas.current?.getTrimmedCanvas().toDataURL("image/png");
    if (dataUrl) onSave(dataUrl);
  };

  return (
    <div className="space-y-2">
      <label className="text-[10px] font-bold uppercase text-text-sec block tracking-wider">{label}</label>
      
      <div className={cn(
        "relative rounded-xl border border-border overflow-hidden bg-white",
        readOnly ? "bg-slate-50" : "hover:border-primary/30 transition-all"
      )}>
        {value ? (
          <div className="h-40 flex items-center justify-center p-4">
            <img src={value} alt="Signature" className="max-h-full object-contain" />
            {!readOnly && (
              <button 
                type="button"
                onClick={onClear}
                className="absolute top-2 right-2 p-2 text-rose-500 hover:bg-rose-50 rounded-full transition-all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : (
          <>
            <SignatureCanvas 
              ref={(ref) => { sigCanvas.current = ref; }}
              penColor="#0067b8"
              canvasProps={{
                className: "w-full h-40 cursor-crosshair",
              }}
              onEnd={save}
            />
            <div className="absolute top-2 right-2 flex gap-1">
              <button 
                type="button"
                onClick={clear}
                className="p-1.5 bg-slate-100 text-text-sec hover:bg-slate-200 rounded-md transition-all"
                title="Clear"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2">
              <p className="text-[9px] font-bold text-slate-300 uppercase tracking-widest pointer-events-none">
                Sign inside the box to confirm
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
