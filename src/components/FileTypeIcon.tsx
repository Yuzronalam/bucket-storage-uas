import React from 'react';
import {
  FileImage,
  FileSpreadsheet,
  FileText,
  Folder,
} from 'lucide-react';

interface FileTypeIconProps {
  kind: 'folder' | 'file';
  extension?: string;
  size?: 'sm' | 'md';
}

export const FileTypeIcon: React.FC<FileTypeIconProps> = ({
  kind,
  extension = '',
  size = 'md',
}) => {
  const boxClass =
    size === 'sm'
      ? 'h-9 w-9 rounded-xl'
      : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]';

  if (kind === 'folder') {
    return (
      <div
        className={`${boxClass} flex shrink-0 items-center justify-center border border-[#E22227]/30 bg-[#440101]/55 text-[#F8FAFC]`}
      >
        <Folder className={`${iconSize} text-[#E22227]`} />
      </div>
    );
  }

  const ext = extension.toLowerCase();
  if (ext === 'pdf') {
    return (
      <div
        className={`${boxClass} flex shrink-0 items-center justify-center border border-[#E22227]/35 bg-[#C7080C]/20 text-[#FCA5A5]`}
      >
        <FileText className={iconSize} />
      </div>
    );
  }

  if (ext === 'xlsx') {
    return (
      <div
        className={`${boxClass} flex shrink-0 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/15 text-[#86EFAC]`}
      >
        <FileSpreadsheet className={iconSize} />
      </div>
    );
  }

  if (ext === 'jpg' || ext === 'jpeg') {
    return (
      <div
        className={`${boxClass} flex shrink-0 items-center justify-center border border-amber-400/30 bg-amber-500/15 text-amber-300`}
      >
        <FileImage className={iconSize} />
      </div>
    );
  }

  // docx & fallback
  return (
    <div
      className={`${boxClass} flex shrink-0 items-center justify-center border border-sky-400/30 bg-sky-500/15 text-sky-300`}
    >
      <FileText className={iconSize} />
    </div>
  );
};
