"use client";

import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Brouillon } from "@/lib/types";

interface Props {
  brouillon: Brouillon;
  onUpdate: (patch: Partial<Brouillon>) => void;
}

export function StepPhotos({ brouillon, onUpdate }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFiles(files: FileList | null) {
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(",")[1];
        onUpdate({ photos: [...brouillon.photos, base64] });
      };
      reader.readAsDataURL(file);
    });
  }

  function removePhoto(idx: number) {
    onUpdate({ photos: brouillon.photos.filter((_, i) => i !== idx) });
  }

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-base font-semibold block mb-1">
          Photos de l'intervention
        </Label>
        <p className="text-sm text-muted-foreground mb-3">
          Panne, pièce remplacée, plaque d'immatriculation...
        </p>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <div className="grid grid-cols-2 gap-3">
        {brouillon.photos.map((photo, i) => (
          <div key={i} className="relative aspect-square rounded-xl overflow-hidden bg-muted">
            <img
              src={`data:image/jpeg;base64,${photo}`}
              alt={`Photo ${i + 1}`}
              className="w-full h-full object-cover"
            />
            <button
              onClick={() => removePhoto(i)}
              className="absolute top-2 right-2 bg-black/60 text-white rounded-full w-7 h-7 flex items-center justify-center text-sm"
            >
              ✕
            </button>
          </div>
        ))}

        <button
          onClick={() => fileRef.current?.click()}
          className="aspect-square rounded-xl border-2 border-dashed border-muted-foreground/30 flex flex-col items-center justify-center text-muted-foreground hover:bg-accent transition-colors"
        >
          <span className="text-3xl mb-1">+</span>
          <span className="text-xs">Ajouter</span>
        </button>
      </div>

      <Button
        variant="outline"
        className="w-full"
        onClick={() => fileRef.current?.click()}
      >
        Prendre une photo
      </Button>

      <p className="text-xs text-muted-foreground text-center">
        {brouillon.photos.length} photo{brouillon.photos.length !== 1 && "s"} — Optionnel, vous pouvez passer cette étape
      </p>
    </div>
  );
}
