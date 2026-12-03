import React, { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface MediaBoxProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
}

export const MediaBox: React.FC<MediaBoxProps> = ({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-video',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClass} ${className} bg-gradient-to-br from-[#F5F7FB] to-[#E7ECF3] dark:from-slate-800 dark:to-slate-900 flex flex-col items-center justify-center p-4 text-center border border-[#E7ECF3] dark:border-slate-800`}
      >
        <ImageIcon className="w-6 h-6 text-[#64748B] dark:text-slate-400 mb-1.5" />
        <span className="text-xs text-[#64748B] dark:text-slate-400 line-clamp-1 max-w-[200px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover`}
      loading="lazy"
    />
  );
};
