import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Image } from '@/components/ui/image';

export default function PhotoLightbox({ photos = [], initialIndex = 0, open, onOpenChange }) {
  const [index, setIndex] = React.useState(initialIndex);

  React.useEffect(() => {
    if (open) setIndex(initialIndex);
  }, [initialIndex, open]);

  if (!photos.length) return null;

  const current = photos[Math.min(index, photos.length - 1)];
  const hasMany = photos.length > 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[92dvh] w-[94vw] max-w-5xl overflow-hidden border-0 bg-slate-950 p-3 text-white sm:h-auto sm:max-h-[92vh] sm:p-4">
        <DialogTitle className="sr-only">Visualizar foto</DialogTitle>
        <div className="relative flex h-full min-h-[70dvh] items-center justify-center sm:min-h-[72vh]">
          <Image
            src={current}
            fittingType="fit"
            className="h-full max-h-[82dvh] w-full max-w-full rounded-md"
            alt="Foto da execução ampliada"
          />
          {hasMany && (
            <>
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="absolute left-2 top-1/2 h-10 w-10 -translate-y-1/2 rounded-full bg-white/90"
                onClick={() => setIndex((i) => (i === 0 ? photos.length - 1 : i - 1))}
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="absolute right-2 top-1/2 h-10 w-10 -translate-y-1/2 rounded-full bg-white/90"
                onClick={() => setIndex((i) => (i + 1) % photos.length)}
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </>
          )}
        </div>
        {hasMany && (
          <p className="text-center text-xs text-slate-300">
            {index + 1} de {photos.length}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
